from datetime import datetime, timezone as dt_tz

from django.test import SimpleTestCase, TestCase

from accounts.models import User
from content.models import Word

from . import srs
from .models import WordProgress


class StageTests(SimpleTestCase):
    """Client rule: 5 stages, +1 correct, −1 wrong, pct = stage × 20, 5 = Sunset."""

    def test_pct_is_stage_times_twenty(self):
        self.assertEqual([srs.mastery_pct(n) for n in range(6)], [0, 20, 40, 60, 80, 100])

    def test_up_and_down_one_stage_within_bounds(self):
        self.assertEqual(srs.next_stage(2, True), 3)
        self.assertEqual(srs.next_stage(2, False), 1)
        self.assertEqual(srs.next_stage(0, False), 0)
        self.assertEqual(srs.next_stage(5, True), 5)

    def test_sunset_is_never_due(self):
        now = datetime(2026, 12, 7, tzinfo=dt_tz.utc)
        self.assertIsNone(srs.next_due(now, 5))
        self.assertEqual(srs.next_due(now, 3), datetime(2026, 12, 14, tzinfo=dt_tz.utc))

    def test_pct_lands_on_frontend_tiers(self):
        # masteryTier.js: 1–49 novice, 50–74 modest, 75–99 refined, 100 sunset
        def tier(pct):
            return "sunset" if pct >= 100 else "refined" if pct >= 75 else "modest" if pct >= 50 else \
                "novice" if pct > 0 else "locked"
        self.assertEqual([tier(srs.mastery_pct(n)) for n in range(6)],
                         ["locked", "novice", "novice", "modest", "refined", "sunset"])


class WordProgressTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("l@example.com", "pw-123456!")
        self.word = Word.objects.create(slug="nam", thai="น้ำ", definition="water")

    def test_record_answer_moves_stage_and_schedule(self):
        p = WordProgress.objects.create(user=self.user, word=self.word)
        now = datetime(2026, 12, 7, tzinfo=dt_tz.utc)
        p.record_answer(True, now=now)
        self.assertEqual((p.stage, p.pct), (1, 20))
        self.assertEqual(p.due_at, datetime(2026, 12, 8, tzinfo=dt_tz.utc))

    def test_five_correct_reviews_reach_sunset(self):
        p = WordProgress.objects.create(user=self.user, word=self.word)
        for _ in range(5):
            p.record_answer(True)
        self.assertEqual((p.stage, p.pct, p.due_at), (5, 100, None))

    def test_wrong_answer_drops_one_stage_and_counts_a_lapse(self):
        p = WordProgress.objects.create(user=self.user, word=self.word)
        p.record_answer(False)
        self.assertEqual((p.stage, p.lapses), (0, 0))  # nothing to drop from
        p.record_answer(True)
        p.record_answer(True)
        p.record_answer(False)
        self.assertEqual((p.stage, p.pct, p.lapses), (1, 20, 1))

    def test_stats_are_percentages(self):
        p = WordProgress(user=self.user, word=self.word, meaning_correct=3, meaning_attempts=4)
        self.assertEqual(p.stats, {"meaningCorrect": 75, "altReviewCorrect": 0})
