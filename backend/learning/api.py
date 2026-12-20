from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Max
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Query, Router, Schema
from pydantic import Field

from accounts.auth import jwt_auth
from config.errors import ApiError
from content import serializers as s
from content.models import AltPrompt, Cluster, Dictionary, Word

from . import grading
from .models import (
    AltReviewSubmission, ReviewAnswer, UserDictionary, UserSynonym, WordNote, WordProgress,
)

router = Router(auth=jwt_auth)


def _word(word_id):
    return get_object_or_404(s.detail_queryset(), slug=word_id)


def _details(user, words):
    return [s.detail(w, user) for w in words]


def unintroduced(user, cluster=None):
    qs = s.detail_queryset().exclude(progress__user=user).order_by("id")
    return qs.filter(clusters__slug=cluster).distinct() if cluster else qs


def due(user, now=None, cluster=None):
    qs = WordProgress.objects.filter(
        user=user, due_at__lte=now or timezone.now(), word__status=Word.Status.PUBLISHED,
    )
    return qs.filter(word__clusters__slug=cluster).distinct() if cluster else qs


def _check_cluster(cluster):
    if cluster and not Cluster.objects.filter(slug=cluster).exists():
        raise ApiError(404, "not_found", f"Unknown cluster '{cluster}'.")


def alt_done_today(user):
    return AltReviewSubmission.objects.filter(user=user, created_at__date=timezone.localdate()).count()


# ── lessons ──────────────────────────────────────────────────────────────────

class LessonOut(Schema):
    words: list[s.WordOut]
    batchSize: int
    remaining: int


class LessonCompleteIn(Schema):
    words: list[str] = Field(min_length=1, max_length=100)


class LessonCompleteOut(Schema):
    introduced: int
    reviewsRemaining: int


@router.get("/lessons/next", response=LessonOut, tags=["lessons"])
def next_lesson(request, limit: Optional[int] = Query(None, ge=1, le=50),
                cluster: Optional[str] = Query(None, description="Only words in this cluster (category).")):
    """Words not yet introduced to this learner, in content order. Read them, then POST /lessons/complete."""
    _check_cluster(cluster)
    limit = limit or settings.LESSON_BATCH_SIZE
    qs = unintroduced(request.auth, cluster)
    return {"words": _details(request.auth, qs[:limit]), "batchSize": settings.LESSON_BATCH_SIZE,
            "remaining": qs.count()}


@router.post("/lessons/complete", response=LessonCompleteOut, tags=["lessons"])
def complete_lesson(request, payload: LessonCompleteIn):
    """Moves the words just read into the learner's review queue (due now). Idempotent."""
    words = Word.objects.filter(slug__in=payload.words, status=Word.Status.PUBLISHED)
    missing = set(payload.words) - set(words.values_list("slug", flat=True))
    if missing:
        raise ApiError(422, "validation_error", "Unknown words.",
                       [{"field": "words", "message": f"Unknown word id '{m}'"} for m in sorted(missing)])
    existing = set(WordProgress.objects.filter(user=request.auth, word__in=words).values_list("word_id", flat=True))
    now = timezone.now()
    new = [WordProgress(user=request.auth, word=w, due_at=now, introduced_at=now) for w in words if w.id not in existing]
    WordProgress.objects.bulk_create(new, ignore_conflicts=True)
    return {"introduced": len(new), "reviewsRemaining": due(request.auth).count()}


# ── reviews & answers ────────────────────────────────────────────────────────

class ReviewQueueOut(Schema):
    words: list[s.WordOut]
    remaining: int


@router.get("/reviews/next", response=ReviewQueueOut, tags=["reviews"])
def next_reviews(request, limit: int = Query(50, ge=1, le=200),
                 cluster: Optional[str] = Query(None, description="Only words in this cluster (category)."),
                 shuffle: bool = Query(False, description="Random order instead of most overdue first.")):
    """Words due for review now — most overdue first, or shuffled."""
    _check_cluster(cluster)
    progress = due(request.auth, cluster=cluster).order_by("?" if shuffle else "due_at")
    ids = list(progress.values_list("word_id", flat=True)[:limit])
    by_id = {w.id: w for w in s.detail_queryset().filter(id__in=ids)}
    return {"words": _details(request.auth, [by_id[i] for i in ids if i in by_id]), "remaining": progress.count()}


class AnswerIn(Schema):
    submissionId: UUID = Field(description="Client-generated UUID; resending the same one returns 409.")
    word: str
    kind: Literal["lesson", "meaning"]
    meaning: str = Field(max_length=200)


class AnswerOut(Schema):
    meaningCorrect: bool
    correct: bool
    typo: bool = Field(description="Accepted, but only as a near miss (small spelling mistake).")
    acceptedAnswers: list[str] = Field(description="Word meanings, then the learner's own synonyms.")
    scheduled: bool = Field(description="True when this answer moved the review schedule (first answer while due).")
    pct: int
    nextDueAt: Optional[datetime] = None
    reviewsRemaining: int


@router.post("/answers", response=AnswerOut, tags=["reviews"])
def submit_answer(request, payload: AnswerIn):
    """
    Grades and records one answer. Send it when the learner moves on (after the
    undo window), not on every Check press. Only the first answer while a word
    is due counts toward the schedule and accuracy; a missed word re-asked in
    the same session is graded and logged but not counted again.
    """
    user = request.auth
    word = get_object_or_404(Word, slug=payload.word, status=Word.Status.PUBLISHED)
    synonyms = UserSynonym.objects.filter(user=user, word=word).values_list("text", flat=True)
    result = grading.grade(payload.kind, payload.meaning, word, synonyms)
    now = timezone.now()
    try:
        with transaction.atomic():
            progress = WordProgress.objects.select_for_update().filter(user=user, word=word).first()
            scheduled = (payload.kind == "meaning" and progress is not None and progress.due_at is not None
                         and progress.due_at <= now)
            ReviewAnswer.objects.create(
                user=user, word=word, kind=payload.kind, meaning=payload.meaning,
                meaning_correct=result["meaningCorrect"], correct=result["correct"], scheduled=scheduled, client_submission_id=payload.submissionId,
                created_at=now,
            )
            if scheduled:
                progress.record_answer(result["correct"], now=now)
                progress.meaning_attempts += 1
                progress.meaning_correct += int(result["meaningCorrect"])
                progress.save()
    except IntegrityError:
        raise ApiError(409, "duplicate_submission", "This answer was already submitted.")
    return {
        **result, "scheduled": scheduled,
        "pct": progress.pct if progress else 0,
        "nextDueAt": progress.due_at if progress else None,
        "reviewsRemaining": due(user, now).count(),
    }


# ── alternative review ───────────────────────────────────────────────────────

class AltGroupOut(Schema):
    id: str
    category: str
    color: str
    accepted: list[s.WordRefOut]


class SolutionOut(Schema):
    thai: str
    en: str


class AltPromptOut(Schema):
    id: str
    imageUrl: Optional[str] = None
    art: Optional[str] = None
    required: int
    words: list[AltGroupOut]
    solutions: list[SolutionOut]
    tip: str
    remaining: int


def _alt_prompts():
    return AltPrompt.objects.filter(status=Word.Status.PUBLISHED).prefetch_related("groups__words", "solutions")


def _alt_payload(prompt, remaining):
    return {
        "id": prompt.slug, "imageUrl": prompt.image_url or None, "art": prompt.art or None,
        "required": prompt.required,
        "words": [{"id": g.key, "category": g.category, "color": g.color,
                   "accepted": [{"id": w.slug, "thai": w.thai, "en": w.display_gloss} for w in g.words.all()]}
                  for g in prompt.groups.all()],
        "solutions": [{"thai": x.thai, "en": x.en} for x in prompt.solutions.all()],
        "tip": prompt.tip, "remaining": remaining,
    }


@router.get("/alt-reviews/next", response=AltPromptOut, tags=["alternative review"])
def next_alt_review(request):
    """The prompt this learner did least recently (never-done first)."""
    remaining = max(0, settings.ALT_REVIEWS_PER_DAY - alt_done_today(request.auth))
    mine = dict(AltReviewSubmission.objects.filter(user=request.auth).values_list("prompt_id").annotate(m=Max("created_at")))
    candidates = sorted(_alt_prompts(), key=lambda p: (p.id in mine, mine.get(p.id) or timezone.now(), p.slug))
    prompt = candidates[0] if candidates else None
    if not prompt:
        raise ApiError(404, "no_prompts", "No alternative review prompts are published yet.")
    return _alt_payload(prompt, remaining)


class AltCheckIn(Schema):
    text: str = Field(min_length=1, max_length=100)


class AltCheckOut(Schema):
    recognized: bool
    word: Optional[s.WordRefOut] = None
    category: Optional[str] = None
    color: Optional[str] = None


def _match(prompt, text):
    text = text.strip()
    for g in prompt.groups.all():
        for w in g.words.all():
            if w.thai == text:
                return g, w
    return None, None


@router.post("/alt-reviews/{prompt_id}/check", response=AltCheckOut, tags=["alternative review"])
def check_alt_word(request, prompt_id: str, payload: AltCheckIn):
    """Tags one typed Thai word, same exact-match rule as the frontend. Nothing is saved."""
    prompt = get_object_or_404(_alt_prompts(), slug=prompt_id)
    g, w = _match(prompt, payload.text)
    if not w:
        return {"recognized": False}
    return {"recognized": True, "word": {"id": w.slug, "thai": w.thai, "en": w.display_gloss},
            "category": g.category, "color": g.color}


class AltCompleteIn(Schema):
    submissionId: UUID
    words: list[str] = Field(min_length=1, max_length=50)


class AltCompleteOut(Schema):
    recognized: list[s.WordRefOut]
    solutions: list[SolutionOut]
    remaining: int


@router.post("/alt-reviews/{prompt_id}/complete", response=AltCompleteOut, tags=["alternative review"])
def complete_alt_review(request, prompt_id: str, payload: AltCompleteIn):
    """
    Records a finished prompt. Every prompt word the learner has started counts
    as one alt-review attempt, and as correct if they typed it — that is what
    the word page's `altReviewCorrect` percentage reports.
    """
    user = request.auth
    prompt = get_object_or_404(_alt_prompts(), slug=prompt_id)
    words = [w.strip() for w in payload.words if w.strip()]
    if len(words) < prompt.required:
        raise ApiError(422, "validation_error", f"Submit at least {prompt.required} words.",
                       [{"field": "words", "message": f"{len(words)} of {prompt.required}"}])
    hits = {}
    for text in words:
        _, w = _match(prompt, text)
        if w:
            hits[w.id] = w
    prompt_words = {w.id: w for g in prompt.groups.all() for w in g.words.all()}
    try:
        with transaction.atomic():
            sub = AltReviewSubmission.objects.create(
                user=user, prompt=prompt, words=words, client_submission_id=payload.submissionId,
            )
            sub.recognized.set(hits.values())
            for p in WordProgress.objects.select_for_update().filter(user=user, word_id__in=prompt_words):
                p.alt_attempts += 1
                p.alt_correct += int(p.word_id in hits)
                p.save(update_fields=["alt_attempts", "alt_correct"])
    except IntegrityError:
        raise ApiError(409, "duplicate_submission", "This review was already submitted.")
    return {
        "recognized": [{"id": w.slug, "thai": w.thai, "en": w.display_gloss} for w in hits.values()],
        "solutions": [{"thai": x.thai, "en": x.en} for x in prompt.solutions.all()],
        "remaining": max(0, settings.ALT_REVIEWS_PER_DAY - alt_done_today(user)),
    }


# ── the learner's own data on a word ─────────────────────────────────────────

class SynonymIn(Schema):
    text: str = Field(min_length=1, max_length=120)


class NoteIn(Schema):
    text: str = Field(min_length=1, max_length=5000)


class NoteOut(Schema):
    note: Optional[str] = None


@router.post("/words/{word_id}/synonyms", response={201: list[str]}, tags=["words"])
def add_synonym(request, word_id: str, payload: SynonymIn):
    """Private to this learner (doc 3.2c). Not accepted as a quiz answer. Returns the full list."""
    word = get_object_or_404(Word, slug=word_id, status=Word.Status.PUBLISHED)
    UserSynonym.objects.get_or_create(user=request.auth, word=word, text=payload.text.strip())
    return 201, list(UserSynonym.objects.filter(user=request.auth, word=word).values_list("text", flat=True))


@router.delete("/words/{word_id}/synonyms", response=list[str], tags=["words"])
def remove_synonym(request, word_id: str, text: str):
    """`?text=` the synonym to remove. Returns the remaining list."""
    word = get_object_or_404(Word, slug=word_id)
    UserSynonym.objects.filter(user=request.auth, word=word, text=text.strip()).delete()
    return list(UserSynonym.objects.filter(user=request.auth, word=word).values_list("text", flat=True))


@router.put("/words/{word_id}/note", response=NoteOut, tags=["words"])
def set_note(request, word_id: str, payload: NoteIn):
    word = get_object_or_404(Word, slug=word_id, status=Word.Status.PUBLISHED)
    note, _ = WordNote.objects.update_or_create(user=request.auth, word=word, defaults={"text": payload.text})
    return {"note": note.text}


@router.delete("/words/{word_id}/note", response={204: None}, tags=["words"])
def delete_note(request, word_id: str):
    WordNote.objects.filter(user=request.auth, word__slug=word_id).delete()
    return 204, None


# ── dictionaries the learner has switched on ─────────────────────────────────

class MyDictionariesIn(Schema):
    ids: list[str] = Field(max_length=20, description="In display order.")


class MyDictionaryOut(Schema):
    id: str
    name: str
    kind: str
    urlTemplate: str


def _my_dictionaries(user):
    return [{"id": u.dictionary.slug, "name": u.dictionary.name, "kind": u.dictionary.kind,
             "urlTemplate": u.dictionary.url_template}
            for u in UserDictionary.objects.filter(user=user).select_related("dictionary")]


@router.get("/me/dictionaries", response=list[MyDictionaryOut], tags=["dictionaries"])
def my_dictionaries(request):
    return _my_dictionaries(request.auth)


@router.put("/me/dictionaries", response=list[MyDictionaryOut], tags=["dictionaries"])
def set_my_dictionaries(request, payload: MyDictionariesIn):
    """Replaces the learner's list. Applies to every word (doc 3.2, option 3)."""
    found = {d.slug: d for d in Dictionary.objects.filter(slug__in=payload.ids)}
    missing = [i for i in payload.ids if i not in found]
    if missing:
        raise ApiError(422, "validation_error", "Unknown dictionaries.",
                       [{"field": "ids", "message": f"Unknown dictionary '{m}'"} for m in missing])
    with transaction.atomic():
        UserDictionary.objects.filter(user=request.auth).delete()
        UserDictionary.objects.bulk_create([
            UserDictionary(user=request.auth, dictionary=found[i], position=n)
            for n, i in enumerate(dict.fromkeys(payload.ids), start=1)
        ])
    return _my_dictionaries(request.auth)


# ── dashboard ────────────────────────────────────────────────────────────────

@router.get("/dashboard", tags=["dashboard"])
def dashboard(request):
    """Everything the signed-in dashboard shows, in one request. See learning/dashboard.py."""
    from .dashboard import build

    return build(request.auth)
