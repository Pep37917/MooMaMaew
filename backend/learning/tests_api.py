"""End-to-end tests of the HTTP API through Django's test client."""
import json
import uuid
from datetime import timedelta
from pathlib import Path

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings
from django.utils import timezone

from accounts.models import DailyActivity, User
from content.models import (
    AltPrompt, AltPromptGroup, AltPromptSolution, Cluster, Dictionary, Example, Notice,
    ThaiAlternative, Word, WordComponent,
)

from . import grading
from .models import ReviewAnswer, WordProgress

PW = "a-Strong-pass-123"


class GradingCasesTests(SimpleTestCase):
    """The shared cases the frontend must also pass."""

    def test_shared_cases(self):
        cases = json.loads((Path(__file__).parent / "grading_cases.json").read_text())["cases"]
        for c in cases:
            meanings = grading.accepted_meanings(c["definition"], c["accepted"], c.get("synonyms", []))
            match = (grading.lesson_match if c["rule"] == "lesson" else grading.review_match)(c["typed"], meanings)
            with self.subTest(**c):
                self.assertEqual(match is not None, c["expected"])
                if c["expected"]:
                    self.assertEqual(match == "typo", c.get("typo", False))


def word(slug, thai, *, status=Word.Status.PUBLISHED, **kw):
    defaults = {"definition": slug}
    defaults.update(kw)
    return Word.objects.create(slug=slug, thai=thai, status=status, **defaults)


class ApiTestCase(TestCase):
    def setUp(self):
        cache.clear()  # throttling state

    def call(self, method, path, data=None, token=None, **extra):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        fn = getattr(self.client, method)
        if method in ("post", "put", "patch") or (method == "delete" and data is not None):
            return fn(f"/api{path}", data=json.dumps(data or {}), content_type="application/json", **headers, **extra)
        return fn(f"/api{path}", data or {}, **headers, **extra)

    def signup(self, email="learner@example.com"):
        r = self.call("post", "/auth/signup", {"name": "Learner", "email": email, "password": PW})
        self.assertEqual(r.status_code, 201, r.content)
        return r.json()

    def token(self, email="learner@example.com"):
        return self.signup(email)["access"]


class AuthTests(ApiTestCase):
    def test_signup_login_me(self):
        self.signup()
        r = self.call("post", "/auth/login", {"email": "LEARNER@example.com", "password": PW})
        self.assertEqual(r.status_code, 200)
        me = self.call("get", "/auth/me", token=r.json()["access"]).json()
        self.assertEqual((me["email"], me["role"]), ("learner@example.com", "learner"))

    def test_duplicate_email_and_weak_password(self):
        self.signup()
        r = self.call("post", "/auth/signup", {"name": "x", "email": "learner@example.com", "password": PW})
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "email_taken"))
        r = self.call("post", "/auth/signup", {"name": "x", "email": "new@example.com", "password": "123"})
        body = r.json()["error"]
        self.assertEqual((r.status_code, body["code"], body["details"][0]["field"]), (422, "validation_error", "password"))

    def test_wrong_password(self):
        self.signup()
        r = self.call("post", "/auth/login", {"email": "learner@example.com", "password": "nope"})
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (401, "invalid_credentials"))

    def test_missing_and_expired_token(self):
        r = self.call("get", "/words")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (401, "not_authenticated"))
        with override_settings(JWT_ACCESS_MINUTES=-1):
            token = self.token()
        r = self.call("get", "/words", token=token)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (401, "token_expired"))

    def test_refresh_rotates_and_logout_revokes(self):
        pair = self.signup()
        r = self.call("post", "/auth/refresh", {"refresh": pair["refresh"]})
        self.assertEqual(r.status_code, 200)
        new = r.json()
        # The used refresh token is now dead.
        r = self.call("post", "/auth/refresh", {"refresh": pair["refresh"]})
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (401, "token_invalid"))
        self.assertEqual(self.call("post", "/auth/logout", {"refresh": new["refresh"]}).status_code, 204)
        self.assertEqual(self.call("post", "/auth/refresh", {"refresh": new["refresh"]}).status_code, 401)

    def test_access_token_cannot_be_used_as_refresh(self):
        pair = self.signup()
        r = self.call("post", "/auth/refresh", {"refresh": pair["access"]})
        self.assertEqual(r.status_code, 401)

    def test_login_is_rate_limited(self):
        codes = [self.call("post", "/auth/login", {"email": "x@example.com", "password": "x"}).status_code
                 for _ in range(12)]
        self.assertIn(429, codes)
        r = self.call("post", "/auth/login", {"email": "x@example.com", "password": "x"})
        self.assertEqual(r.json()["error"]["code"], "rate_limited")

    def test_validation_envelope(self):
        r = self.call("post", "/auth/login", {"email": "not-an-email"})
        body = r.json()["error"]
        self.assertEqual((r.status_code, body["code"]), (422, "validation_error"))
        self.assertTrue({d["field"] for d in body["details"]} >= {"email", "password"})

    def test_activity_day_recorded(self):
        token = self.token()
        self.call("get", "/clusters", token=token)
        self.call("get", "/clusters", token=token)
        self.assertEqual(DailyActivity.objects.count(), 1)


class ContentApiTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.t = self.token()
        self.general = Cluster.objects.create(slug="general", name="General", icon="🧩")
        self.tu = word("tu", "ตู้", definition="cabinet")
        self.yen = word("yen", "เย็น", definition="cold", accepted=["cool"])
        self.tuyen = word("tuyen", "ตู้เย็น", definition="fridge",
                          gloss="fridge, refrigerator", accepted=["refrigerator"])
        word("draft", "ร่าง", status=Word.Status.DRAFT)
        for w in (self.tu, self.yen, self.tuyen):
            w.clusters.add(self.general)
        WordComponent.objects.create(compound=self.tuyen, component=self.tu, position=1)
        WordComponent.objects.create(compound=self.tuyen, component=self.yen, position=2)
        Example.objects.create(word=self.tuyen, thai="ช่วยปิดตู้เย็นด้วย", en="Please close the fridge")
        ThaiAlternative.objects.create(word=self.tuyen, thai="ตู้แช่", en="chiller")

    def test_list_search_filter_and_paging(self):
        r = self.call("get", "/words", token=self.t).json()
        self.assertEqual(r["count"], 3)  # draft hidden
        self.assertEqual(self.call("get", "/words", {"q": "fridge"}, token=self.t).json()["count"], 1)
        self.assertEqual(self.call("get", "/words", {"q": "ตู้"}, token=self.t).json()["count"], 2)
        self.assertEqual(self.call("get", "/words", {"q": "tuyen"}, token=self.t).json()["count"], 1)  # exact id
        self.assertEqual(self.call("get", "/words", {"q": "tu"}, token=self.t).json()["count"], 1)     # not a prefix
        page = self.call("get", "/words", {"page": 2, "pageSize": 2}, token=self.t).json()
        self.assertEqual((page["count"], [w["id"] for w in page["items"]]), (3, ["tuyen"]))  # import order

    def test_word_detail_shape(self):
        w = self.call("get", "/words/tuyen", token=self.t).json()
        self.assertEqual(w["en"], "fridge, refrigerator")
        self.assertEqual([c["id"] for c in w["components"]], ["tu", "yen"])
        self.assertEqual(w["thaiAlt"], [{"thai": "ตู้แช่", "en": "chiller"}])
        self.assertNotIn("tone", w)
        self.assertNotIn("roman", w)
        self.assertEqual(w["clusterTags"], [{"cluster": "general", "label": "General"}])
        self.assertEqual((w["pct"], w["note"], w["userSyns"]), (0, None, []))
        yen = self.call("get", "/words/yen", token=self.t).json()
        self.assertEqual([c["id"] for c in yen["compounds"]], ["tuyen"])

    def test_draft_word_is_404(self):
        r = self.call("get", "/words/draft", token=self.t)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (404, "not_found"))

    def test_clusters(self):
        r = self.call("get", "/clusters", token=self.t).json()
        self.assertEqual((r[0]["id"], r[0]["wordCount"], r[0]["pct"]), ("general", 3, 0))
        d = self.call("get", "/clusters/general", token=self.t).json()
        self.assertEqual(len(d["words"]), 3)

    def test_synonyms_note_and_dictionaries(self):
        self.assertEqual(self.call("post", "/words/tuyen/synonyms", {"text": "cooler"}, token=self.t).json(), ["cooler"])
        self.assertEqual(self.call("delete", "/words/tuyen/synonyms?text=cooler", token=self.t).json(), [])
        self.call("put", "/words/tuyen/note", {"text": "cold cabinet"}, token=self.t)
        Dictionary.objects.create(slug="longdo", name="Longdo", url_template="https://dict.longdo.com/search/{thai}")
        r = self.call("put", "/me/dictionaries", {"ids": ["longdo"]}, token=self.t)
        self.assertEqual(r.status_code, 200)
        w = self.call("get", "/words/tuyen", token=self.t).json()
        self.assertEqual(w["note"], "cold cabinet")
        self.assertTrue(w["dictionaries"][0]["url"].startswith("https://dict.longdo.com/search/%E0%B8"))
        r = self.call("put", "/me/dictionaries", {"ids": ["nope"]}, token=self.t)
        self.assertEqual(r.status_code, 422)
        self.assertEqual(self.call("delete", "/words/tuyen/note", token=self.t).status_code, 204)

    def test_other_learners_data_is_private(self):
        self.call("post", "/words/tuyen/synonyms", {"text": "cooler"}, token=self.t)
        other = self.token("other@example.com")
        self.assertEqual(self.call("get", "/words/tuyen", token=other).json()["userSyns"], [])


class LearningFlowTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.t = self.token()
        self.user = User.objects.get(email="learner@example.com")
        c = Cluster.objects.create(slug="food", name="Food", icon="🍜", accent_to="#123456")
        for slug, thai in [("kin", "กิน"), ("nam", "น้ำ"), ("muu", "หมู")]:
            word(slug, thai, definition={"kin": "eat", "nam": "water", "muu": "pig"}[slug]).clusters.add(c)

    def answer(self, word_id, meaning, kind="meaning", sid=None):
        return self.call("post", "/answers", {"submissionId": str(sid or uuid.uuid4()), "word": word_id,
                                              "kind": kind, "meaning": meaning}, token=self.t)

    def test_lesson_to_review_flow(self):
        lesson = self.call("get", "/lessons/next", {"limit": 2}, token=self.t).json()
        self.assertEqual(([w["id"] for w in lesson["words"]], lesson["remaining"]), (["kin", "nam"], 3))
        r = self.call("post", "/lessons/complete", {"words": ["kin", "nam"]}, token=self.t).json()
        self.assertEqual(r, {"introduced": 2, "reviewsRemaining": 2})
        self.assertEqual(self.call("get", "/lessons/next", token=self.t).json()["remaining"], 1)
        queue = self.call("get", "/reviews/next", token=self.t).json()
        self.assertEqual(sorted(w["id"] for w in queue["words"]), ["kin", "nam"])

        ok = self.answer("kin", "Eat!").json()
        self.assertTrue(ok["correct"] and ok["scheduled"])
        self.assertGreater(ok["pct"], 0)
        self.assertEqual(ok["reviewsRemaining"], 1)

        miss = self.answer("nam", "fire").json()
        self.assertEqual((miss["correct"], miss["meaningCorrect"], miss["acceptedAnswers"]), (False, False, ["water"]))
        # Re-asked in the same session: graded, logged, but not counted again.
        again = self.answer("nam", "water").json()
        self.assertTrue(again["correct"])
        self.assertFalse(again["scheduled"])
        p = WordProgress.objects.get(user=self.user, word__slug="nam")
        self.assertEqual((p.meaning_attempts, p.meaning_correct, p.stage), (1, 0, 0))
        self.assertEqual(ReviewAnswer.objects.filter(user=self.user).count(), 3)

    def test_own_synonym_and_small_typo_count_as_correct(self):
        self.call("post", "/lessons/complete", {"words": ["nam"]}, token=self.t)
        self.assertFalse(self.answer("nam", "liquid", kind="lesson").json()["correct"])
        self.call("post", "/words/nam/synonyms", {"text": "liquid"}, token=self.t)
        r = self.answer("nam", "Liquid").json()
        self.assertEqual((r["correct"], r["typo"], r["acceptedAnswers"]), (True, False, ["water", "liquid"]))
        r = self.answer("nam", "watr", kind="lesson").json()
        self.assertEqual((r["correct"], r["typo"]), (True, True))
        # Another learner's synonym doesn't count for me.
        other = self.token("other@example.com")
        self.call("post", "/lessons/complete", {"words": ["nam"]}, token=other)
        r = self.call("post", "/answers", {"submissionId": str(uuid.uuid4()), "word": "nam", "kind": "meaning",
                                          "meaning": "liquid"}, token=other).json()
        self.assertFalse(r["correct"])

    def test_five_correct_reviews_reach_sunset_and_leave_the_queue(self):
        self.call("post", "/lessons/complete", {"words": ["kin"]}, token=self.t)
        for stage in range(1, 6):
            WordProgress.objects.filter(user=self.user, word__slug="kin").update(due_at=timezone.now())
            r = self.answer("kin", "eat").json()
            self.assertEqual((r["scheduled"], r["pct"]), (True, stage * 20))
        self.assertIsNone(r["nextDueAt"])
        self.assertEqual(self.call("get", "/reviews/next", token=self.t).json()["remaining"], 0)
        self.assertFalse(self.answer("kin", "eat").json()["scheduled"])  # Sunset: graded, never rescheduled

    def test_lesson_answers_use_forgiving_rule_and_dont_schedule(self):
        self.call("post", "/lessons/complete", {"words": ["kin"]}, token=self.t)
        r = self.answer("kin", "to eat rice", kind="lesson").json()
        self.assertTrue(r["correct"])
        self.assertFalse(r["scheduled"])
        r = self.answer("kin", "to eat rice", kind="meaning").json()
        self.assertFalse(r["meaningCorrect"])  # review rule is exact

    def test_duplicate_submission_is_409(self):
        sid = uuid.uuid4()
        self.assertEqual(self.answer("kin", "eat", sid=sid).status_code, 200)
        r = self.answer("kin", "eat", sid=sid)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "duplicate_submission"))

    def test_complete_rejects_unknown_words(self):
        r = self.call("post", "/lessons/complete", {"words": ["kin", "ghost"]}, token=self.t)
        self.assertEqual(r.status_code, 422)
        self.assertFalse(WordProgress.objects.exists())

    def test_dashboard(self):
        Notice.objects.create(version="6.9", published_on=timezone.localdate(), items=["New lesson pipeline"])
        self.call("post", "/lessons/complete", {"words": ["kin", "nam"]}, token=self.t)
        self.answer("kin", "eat")
        p = WordProgress.objects.get(user=self.user, word__slug="nam")
        p.meaning_attempts, p.meaning_correct = 4, 1
        p.save()
        d = self.call("get", "/dashboard", token=self.t).json()
        self.assertEqual(d["lessons"]["remaining"], 1)
        self.assertEqual(d["lessons"]["upcomingWords"][0], {"id": "muu", "thai": "หมู", "en": "pig", "dot": "#123456"})
        self.assertEqual(d["reviews"]["remaining"], 1)
        self.assertEqual(d["reviews"]["streakDays"], 1)
        self.assertEqual(d["reviews"]["commonMistakes"][0]["id"], "nam")
        self.assertEqual(d["loginStreak"]["days"], 1)
        self.assertEqual(d["loginStreak"]["weekDays"][-1]["state"], "today")
        self.assertEqual(d["reviewsAccuracy"]["allTime"], 100)
        self.assertEqual(d["notices"][0]["version"], "6.9")
        self.assertEqual(d["wordsByTier"]["novice"], 1)

    def test_login_streak_counts_consecutive_days(self):
        today = timezone.localdate()
        for i in (1, 2, 3, 6):
            DailyActivity.objects.create(user=self.user, day=today - timedelta(days=i))
        d = self.call("get", "/dashboard", token=self.t).json()["loginStreak"]
        self.assertEqual((d["days"], d["bestStreak"]), (4, 4))
        self.assertEqual(d["since"], str(today - timedelta(days=3)))


class AltReviewTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.t = self.token()
        self.user = User.objects.get(email="learner@example.com")
        tao, khiao = word("tao", "เต่า", definition="turtle"), word("khiao", "เขียว", definition="green")
        self.prompt = AltPrompt.objects.create(slug="turtle", art="turtle", required=2, tip="tip",
                                               status=Word.Status.PUBLISHED)
        g = AltPromptGroup.objects.create(prompt=self.prompt, key="noun", category="Noun", color="#B678E0")
        g.words.add(tao)
        g2 = AltPromptGroup.objects.create(prompt=self.prompt, key="adjective", category="Adjective", position=2)
        g2.words.add(khiao)
        AltPromptSolution.objects.create(prompt=self.prompt, thai="เต่าสีเขียว", en="A green turtle")
        WordProgress.objects.create(user=self.user, word=tao)
        WordProgress.objects.create(user=self.user, word=khiao)

    def test_next_check_complete(self):
        p = self.call("get", "/alt-reviews/next", token=self.t).json()
        self.assertEqual((p["id"], p["required"], p["remaining"]), ("turtle", 2, 10))
        self.assertEqual(p["words"][0]["accepted"][0]["id"], "tao")
        r = self.call("post", "/alt-reviews/turtle/check", {"text": " เต่า "}, token=self.t).json()
        self.assertEqual((r["recognized"], r["category"]), (True, "Noun"))
        self.assertFalse(self.call("post", "/alt-reviews/turtle/check", {"text": "แมว"}, token=self.t).json()["recognized"])

        too_few = self.call("post", "/alt-reviews/turtle/complete",
                            {"submissionId": str(uuid.uuid4()), "words": ["เต่า"]}, token=self.t)
        self.assertEqual(too_few.status_code, 422)
        sid = str(uuid.uuid4())
        done = self.call("post", "/alt-reviews/turtle/complete", {"submissionId": sid, "words": ["เต่า", "แมว"]},
                         token=self.t).json()
        self.assertEqual(([w["id"] for w in done["recognized"]], done["remaining"]), (["tao"], 9))
        tao = WordProgress.objects.get(user=self.user, word__slug="tao")
        khiao = WordProgress.objects.get(user=self.user, word__slug="khiao")
        self.assertEqual((tao.alt_correct, tao.alt_attempts, khiao.alt_correct, khiao.alt_attempts), (1, 1, 0, 1))
        dup = self.call("post", "/alt-reviews/turtle/complete", {"submissionId": sid, "words": ["เต่า", "แมว"]},
                        token=self.t)
        self.assertEqual(dup.status_code, 409)

    def test_no_prompts(self):
        AltPrompt.objects.update(status=Word.Status.DRAFT)
        r = self.call("get", "/alt-reviews/next", token=self.t)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (404, "no_prompts"))


class CategoryFilterTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.t = self.token()
        food = Cluster.objects.create(slug="food", name="Food")
        work = Cluster.objects.create(slug="work", name="Work")
        word("kin", "กิน").clusters.add(food)
        word("ngan", "งาน").clusters.add(work)
        word("nam", "น้ำ").clusters.add(food)

    def test_lessons_and_reviews_by_cluster(self):
        r = self.call("get", "/lessons/next", {"cluster": "food"}, token=self.t).json()
        self.assertEqual(([w["id"] for w in r["words"]], r["remaining"]), (["kin", "nam"], 2))
        self.call("post", "/lessons/complete", {"words": ["kin", "ngan", "nam"]}, token=self.t)
        r = self.call("get", "/reviews/next", {"cluster": "work"}, token=self.t).json()
        self.assertEqual([w["id"] for w in r["words"]], ["ngan"])
        r = self.call("get", "/reviews/next", {"cluster": "food", "shuffle": "true"}, token=self.t).json()
        self.assertEqual(sorted(w["id"] for w in r["words"]), ["kin", "nam"])

    def test_unknown_cluster_is_404(self):
        r = self.call("get", "/lessons/next", {"cluster": "nope"}, token=self.t)
        self.assertEqual(r.status_code, 404)


class DeleteAccountTests(ApiTestCase):
    def test_delete_requires_confirmation_and_password(self):
        pair = self.signup()
        t = pair["access"]
        r = self.call("delete", "/auth/me", {"password": PW, "confirm": "nope"}, token=t)
        self.assertEqual(r.status_code, 422)
        r = self.call("delete", "/auth/me", {"password": "wrong", "confirm": "DELETE"}, token=t)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (403, "wrong_password"))
        word("kin", "กิน")
        self.call("post", "/lessons/complete", {"words": ["kin"]}, token=t)
        r = self.call("delete", "/auth/me", {"password": PW, "confirm": "DELETE"}, token=t)
        self.assertEqual(r.status_code, 204)
        self.assertFalse(User.objects.filter(email="learner@example.com").exists())
        self.assertFalse(WordProgress.objects.exists())
        # Old tokens die with the account.
        self.assertEqual(self.call("get", "/auth/me", token=t).status_code, 401)
        self.assertEqual(self.call("post", "/auth/refresh", {"refresh": pair["refresh"]}).status_code, 401)

    def test_admin_cannot_self_delete(self):
        self.signup()
        User.objects.filter(email="learner@example.com").update(role=User.Role.ADMIN)
        t = self.call("post", "/auth/login", {"email": "learner@example.com", "password": PW}).json()["access"]
        r = self.call("delete", "/auth/me", {"password": PW, "confirm": "DELETE"}, token=t)
        self.assertEqual(r.status_code, 403)
