"""
Per-learner state: everything that differs between two people studying the
same word. Architecture doc 3.1 — pct, stats, note, userSyns and dictionaries
belong here, never on the shared Word row.
"""
from django.conf import settings
from django.db import models
from django.utils import timezone

from content.models import AltPrompt, Dictionary, Word

from . import srs


class WordProgress(models.Model):
    """One row per (learner, word) once the word has been introduced in a lesson."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progress")
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="progress")

    # Scheduling — the source of truth for mastery.
    interval_days = models.FloatField(default=0)
    ease = models.FloatField(default=srs.STARTING_EASE)
    reps = models.PositiveIntegerField(default=0, help_text="Consecutive correct answers counted by the scheduler.")
    lapses = models.PositiveIntegerField(default=0, help_text="Times answered wrong after being learned.")
    due_at = models.DateTimeField(default=timezone.now, db_index=True)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)

    # Accuracy shown on the word page (frontend `stats`), kept as raw counts.
    meaning_correct = models.PositiveIntegerField(default=0)
    meaning_attempts = models.PositiveIntegerField(default=0)
    alt_correct = models.PositiveIntegerField(default=0)
    alt_attempts = models.PositiveIntegerField(default=0)

    introduced_at = models.DateTimeField(default=timezone.now)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "word"], name="unique_user_word_progress")]
        indexes = [models.Index(fields=["user", "due_at"])]
        verbose_name_plural = "word progress"

    def __str__(self):
        return f"{self.user} · {self.word.slug}"

    @property
    def pct(self):
        return srs.mastery_pct(self.interval_days, self.reps)

    @staticmethod
    def _rate(correct, attempts):
        return round(100 * correct / attempts) if attempts else 0

    @property
    def stats(self):
        """Same shape as the frontend's `stats`: percentages."""
        return {
            "meaningCorrect": self._rate(self.meaning_correct, self.meaning_attempts),
            "altReviewCorrect": self._rate(self.alt_correct, self.alt_attempts),
        }

    def record_answer(self, correct, now=None):
        now = now or timezone.now()
        was_learned = self.reps > 0
        self.interval_days, self.ease, self.reps = srs.schedule(
            interval_days=self.interval_days, ease=self.ease, reps=self.reps, correct=correct,
        )
        if not correct and was_learned:
            self.lapses += 1
        self.last_reviewed_at = now
        self.due_at = srs.next_due(now, self.interval_days)


class ReviewAnswer(models.Model):
    """
    Append-only log of every graded answer (lesson batch quiz or meaning review).
    `client_submission_id` makes a retried request idempotent — a duplicate is
    rejected with 409 (doc 1.1). `scheduled` marks the answers that moved the
    SRS schedule: only the first answer while a word is due counts, so a missed
    word re-asked later in the same session does not count twice.
    """

    class Kind(models.TextChoices):
        LESSON = "lesson", "Lesson batch review"
        MEANING = "meaning", "Meaning + tone review"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="answers")
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="answers")
    kind = models.CharField(max_length=10, choices=Kind.choices)
    meaning = models.CharField(max_length=200, blank=True)
    tone = models.CharField(max_length=8, blank=True)
    meaning_correct = models.BooleanField(default=False)
    tone_correct = models.BooleanField(default=False)
    correct = models.BooleanField()
    scheduled = models.BooleanField(default=False)
    client_submission_id = models.UUIDField(unique=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "created_at"])]


class AltReviewSubmission(models.Model):
    """One completed Alternative Review prompt: the Thai words the learner typed."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alt_reviews")
    prompt = models.ForeignKey(AltPrompt, on_delete=models.CASCADE, related_name="submissions")
    words = models.JSONField(default=list, help_text="Words as typed, in order.")
    recognized = models.ManyToManyField(Word, blank=True, related_name="alt_review_hits")
    client_submission_id = models.UUIDField(unique=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "created_at"])]


class UserSynonym(models.Model):
    """A learner's own synonym (frontend `userSyns`). Private to that learner (doc 3.2c)."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="synonyms")
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="user_synonyms")
    text = models.CharField(max_length=120)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "word", "text"], name="unique_user_synonym")]


class WordNote(models.Model):
    """A learner's private note on a word (frontend `note`)."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notes")
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="notes")
    text = models.TextField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "word"], name="unique_user_word_note")]


class UserDictionary(models.Model):
    """
    Dictionaries a learner has switched on, applied to every word — option 3 of
    the three models in doc 3.2 (the client's stated preference, pending their
    confirmation). One row per learner per dictionary instead of per word.
    """

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="dictionaries")
    dictionary = models.ForeignKey(Dictionary, on_delete=models.CASCADE, related_name="users")
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["user", "position"]
        constraints = [models.UniqueConstraint(fields=["user", "dictionary"], name="unique_user_dictionary")]
        verbose_name_plural = "user dictionaries"
