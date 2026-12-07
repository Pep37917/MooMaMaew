from datetime import datetime, timezone as dt_tz

from django.test import SimpleTestCase, TestCase

from accounts.models import User
from content.models import Word

from . import srs
from .models import WordProgress


class MasteryPctTests(SimpleTestCase):
    """The curve must land on the frontend's tier boundaries (masteryTier.js)."""

    def test_never_learned_is_zero(self):
        self.assertEqual(srs.mastery_pct(0, 0), 0)
        self.assertEqual(srs.mastery_pct(5, 0), 0)

    def test_one_day_is_novice(self):
        self.assertTrue(1 <= srs.mastery_pct(1, 1) < 50)

    def test_two_weeks_is_modest(self):
        self.assertTrue(50 <= srs.mastery_pct(14, 4) < 75)

    def test_two_months_is_refined(self):
        self.assertTrue(75 <= srs.mastery_pct(60, 6) < 100)

    def test_top_tier_and_cap(self):
        self.assertEqual(srs.mastery_pct(srs.TOP_TIER_DAYS, 9), 100)
        self.assertEqual(srs.mastery_pct(1000, 12), 100)

    def test_monotonic(self):
        values = [srs.mastery_pct(d, 1) for d in range(1, 400)]
        self.assertEqual(values, sorted(values))


class ScheduleTests(SimpleTestCase):
    def test_learning_steps_then_ease(self):
        i, e, r = srs.schedule(interval_days=0, ease=2.5, reps=0, correct=True)
        self.assertEqual((i, r), (1.0, 1))
        i, e, r = srs.schedule(interval_days=i, ease=e, reps=r, correct=True)
        self.assertEqual((i, r), (3.0, 2))
        i2, _, r = srs.schedule(interval_days=i, ease=e, reps=r, correct=True)
        self.assertEqual(r, 3)
        self.assertAlmostEqual(i2, round(3.0 * e, 2))

    def test_wrong_answer_resets_interval_and_lowers_ease(self):
        i, e, r = srs.schedule(interval_days=40, ease=2.5, reps=5, correct=False)
        self.assertEqual(i, 1.0)
        self.assertAlmostEqual(e, 2.3)
        self.assertEqual(r, 5)

    def test_ease_has_a_floor(self):
        _, e, _ = srs.schedule(interval_days=1, ease=srs.MIN_EASE, reps=1, correct=False)
        self.assertEqual(e, srs.MIN_EASE)


class WordProgressTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("l@example.com", "pw-123456!")
        self.word = Word.objects.create(slug="nam", thai="น้ำ", roman="náam", tone="high", definition="water")

    def test_record_answer_updates_schedule_and_pct(self):
        p = WordProgress.objects.create(user=self.user, word=self.word)
        now = datetime(2026, 12, 7, tzinfo=dt_tz.utc)
        p.record_answer(True, now=now)
        self.assertEqual(p.interval_days, 1.0)
        self.assertEqual(p.due_at, datetime(2026, 12, 8, tzinfo=dt_tz.utc))
        self.assertGreater(p.pct, 0)

    def test_lapse_counted_only_after_learned(self):
        p = WordProgress.objects.create(user=self.user, word=self.word)
        p.record_answer(False)
        self.assertEqual(p.lapses, 0)
        p.record_answer(True)
        p.record_answer(False)
        self.assertEqual(p.lapses, 1)

    def test_stats_are_percentages(self):
        p = WordProgress(user=self.user, word=self.word, meaning_correct=3, meaning_attempts=4)
        self.assertEqual(p.stats, {"meaningCorrect": 75, "altReviewCorrect": 0})
