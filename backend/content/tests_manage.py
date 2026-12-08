"""Tests for the back-office API (/api/manage)."""
import io
import json
import shutil
import tempfile

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from accounts.models import User
from accounts.tokens import issue_pair

from .models import Cluster, SyllableAudio, Word, WordComponent
from .tests_importer import TEMPLATE

MP3 = b"ID3\x04\x00\x00\x00\x00\x00\x00" + b"\x00" * 200

TMP_MEDIA = tempfile.mkdtemp(prefix="mmm-test-media-")


def word_body(slug="tuyen", **kw):
    body = {
        "id": slug, "thai": "ตู้เย็น", "roman": "dtûu-yen", "tone": "falling", "definition": "fridge",
        "en": "fridge, refrigerator", "accepted": ["refrigerator", " refrigerator ", ""], "clusters": ["general"],
        "typeTags": ["Noun"], "examples": [{"thai": "ช่วยปิดตู้เย็นด้วย", "en": "Please close the fridge"}],
        "thaiAlt": [{"thai": "ตู้แช่", "en": "chiller"}],
        "syllables": [{"thai": "ตู้", "roman": "dtûu", "tone": "falling"}, {"thai": "เย็น", "roman": "yen", "tone": "mid"}],
        "status": "published",
    }
    body.update(kw)
    return body


@override_settings(MEDIA_ROOT=TMP_MEDIA, MEDIA_PUBLIC_URL="https://api.example/media/")
class ManageApiTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TMP_MEDIA, ignore_errors=True)

    def setUp(self):
        cache.clear()
        self.editor = User.objects.create_user("editor@example.com", "x-Strong-pass-1", role=User.Role.EDITOR)
        self.learner = User.objects.create_user("learner@example.com", "x-Strong-pass-1")
        self.t = issue_pair(self.editor)["access"]
        Cluster.objects.create(slug="general", name="General")

    def call(self, method, path, data=None, token=None, multipart=False):
        h = {"HTTP_AUTHORIZATION": f"Bearer {token or self.t}"}
        fn = getattr(self.client, method)
        if multipart:
            return fn(f"/api/manage{path}", data, **h)
        if data is not None:
            return fn(f"/api/manage{path}", json.dumps(data), content_type="application/json", **h)
        return fn(f"/api/manage{path}", **h)

    def test_learner_is_forbidden(self):
        r = self.call("get", "/words", token=issue_pair(self.learner)["access"])
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (403, "forbidden"))

    def test_cluster_crud(self):
        r = self.call("post", "/clusters", {"id": "food", "name": "Food", "icon": "🍜"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(self.call("post", "/clusters", {"id": "food", "name": "Again"}).status_code, 409)
        r = self.call("put", "/clusters/food", {"id": "food", "name": "Food & Drink", "icon": "🍜"})
        self.assertEqual(r.json()["name"], "Food & Drink")
        self.assertEqual(self.call("delete", "/clusters/food").status_code, 204)
        self.assertFalse(Cluster.objects.filter(slug="food").exists())

    def test_word_create_read_update(self):
        Word.objects.create(slug="tu", thai="ตู้", roman="dtûu", tone="falling", definition="cabinet")
        r = self.call("post", "/words", word_body(components=["tu"]))
        self.assertEqual(r.status_code, 201, r.content)
        w = r.json()
        self.assertEqual(w["accepted"], ["refrigerator"])  # trimmed, blanks and duplicates dropped
        self.assertEqual(w["components"], ["tu"])
        self.assertEqual(len(w["syllables"]), 2)
        # PUT replaces children
        r = self.call("put", "/words/tuyen", word_body(examples=[], syllables=[], components=[], status="draft"))
        w = r.json()
        self.assertEqual((w["examples"], w["syllables"], w["components"], w["status"]), ([], [], [], "draft"))
        self.assertEqual(self.call("put", "/words/tuyen", word_body(id="renamed")).status_code, 422)
        rows = self.call("get", "/words?status=draft").json()
        self.assertEqual([x["id"] for x in rows["items"]], ["tu", "tuyen"])  # `tu` was created as a draft
        rows = self.call("get", "/words?status=published").json()
        self.assertEqual(rows["count"], 0)

    def test_word_validation(self):
        for body, field in [
            (word_body(clusters=["nope"]), "clusters"),
            (word_body(typeTags=["Pronoun"]), "typeTags"),
            (word_body(components=["tuyen"]), "components"),
            (word_body(components=["ghost"]), "components"),
            (word_body(id="Bad Id"), "id"),
            (word_body(tone="squeaky"), "tone"),
        ]:
            r = self.call("post", "/words", body)
            self.assertEqual(r.status_code, 422, (field, r.content))
            self.assertIn(field, [d["field"] for d in r.json()["error"]["details"]])
        self.assertFalse(Word.objects.exists())

    def test_delete_refused_while_component(self):
        self.call("post", "/words", word_body(slug="tu", thai="ตู้", components=[]))
        self.call("post", "/words", word_body(components=["tu"]))
        r = self.call("delete", "/words/tu")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "in_use"))
        self.assertEqual(self.call("delete", "/words/tuyen").status_code, 204)
        self.assertEqual(self.call("delete", "/words/tu").status_code, 204)
        self.assertFalse(WordComponent.objects.exists())

    def test_word_audio_upload_and_replace(self):
        self.call("post", "/words", word_body())
        r = self.call("post", "/words/tuyen/audio", {"file": SimpleUploadedFile("tuyen.mp3", MP3, "audio/mpeg")}, multipart=True)
        self.assertEqual(r.status_code, 200, r.content)
        self.assertTrue(r.json()["audioUrl"].startswith("https://api.example/media/audio/words/tuyen"))
        first = Word.objects.get(slug="tuyen").audio.name
        self.call("post", "/words/tuyen/audio", {"file": SimpleUploadedFile("v2.mp3", MP3, "audio/mpeg")}, multipart=True)
        w = Word.objects.get(slug="tuyen")
        self.assertNotEqual(w.audio.name, first)
        self.assertFalse(w.audio.storage.exists(first))  # old file cleaned up
        self.assertEqual(self.call("delete", "/words/tuyen/audio").status_code, 204)
        self.assertFalse(Word.objects.get(slug="tuyen").audio)

    def test_audio_rejects_non_audio(self):
        self.call("post", "/words", word_body())
        for name, data in [("x.exe", MP3), ("fake.mp3", b"<html>not audio</html>"),
                           ("big.mp3", b"ID3" + b"\x00" * (5 * 1024 * 1024 + 1))]:
            r = self.call("post", "/words/tuyen/audio", {"file": SimpleUploadedFile(name, data)}, multipart=True)
            self.assertEqual(r.status_code, 422, name)

    def test_syllable_audio_and_plan(self):
        self.call("post", "/words", word_body())
        plan = self.call("get", "/syllable-audio/plan").json()
        self.assertEqual((plan["distinctSyllables"], plan["needed"], plan["recorded"]), (2, 2, 0))
        self.assertEqual(self.call("get", "/syllable-audio/plan?includeDecoys=true").json()["needed"], 10)
        r = self.call("post", "/syllable-audio",
                      {"base": "dtûu", "tone": "falling", "file": SimpleUploadedFile("dtuu.mp3", MP3)}, multipart=True)
        self.assertEqual((r.status_code, r.json()["base"]), (200, "dtuu"))
        self.assertEqual(SyllableAudio.objects.get().base, "dtuu")
        plan = self.call("get", "/syllable-audio/plan").json()
        self.assertEqual((plan["recorded"], plan["missing"]), (1, 1))
        # The learner-facing word now carries the syllable's audio.
        learner_token = issue_pair(self.learner)["access"]
        w = self.client.get("/api/words/tuyen", HTTP_AUTHORIZATION=f"Bearer {learner_token}").json()
        self.assertTrue(w["syllables"][0]["audioUrl"].endswith(".mp3"))

    def test_excel_import_dry_run_then_apply(self):
        data = TEMPLATE.read_bytes()
        r = self.call("post", "/import", {"file": SimpleUploadedFile("t.xlsx", data)}, multipart=True).json()
        self.assertEqual((r["ok"], r["applied"], r["created"]["Words"]), (True, False, 4))
        self.assertFalse(Word.objects.filter(slug="kin").exists())
        r = self.call("post", "/import", {"file": SimpleUploadedFile("t.xlsx", data), "dryRun": "false"}, multipart=True).json()
        self.assertTrue(r["applied"])
        self.assertTrue(Word.objects.filter(slug="kin").exists())
        bad = self.call("post", "/import", {"file": SimpleUploadedFile("t.csv", io.BytesIO(b"x").read())}, multipart=True)
        self.assertEqual(bad.status_code, 422)
