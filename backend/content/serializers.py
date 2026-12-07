"""
Word payloads in the exact shape of the frontend's src/data/words.js, so the
React screens can swap the import for a fetch without renaming fields.

Two deliberate differences, both from the backend model:
- `compositions` is split into `components` (words this one is built from)
  and `compounds` (longer words built from this one).
- `syllables` is new: per-syllable tone plus the audio URL for the tone quiz.
"""
from typing import Optional

from django.db.models import Prefetch
from ninja import Schema

from learning.models import UserDictionary, UserSynonym, WordNote, WordProgress

from .models import Cluster, SyllableAudio, Word, WordComponent, base_roman


# ── schemas ──────────────────────────────────────────────────────────────────

class ThaiAltOut(Schema):
    thai: str
    en: Optional[str] = None


class WordRefOut(Schema):
    id: str
    thai: str
    en: str


class ClusterTagOut(Schema):
    cluster: str
    label: str


class ExampleOut(Schema):
    thai: str
    en: str


class SyllableOut(Schema):
    thai: str
    roman: str
    tone: str
    audioUrl: Optional[str] = None


class StatsOut(Schema):
    meaningCorrect: int
    altReviewCorrect: int


class DictionaryLinkOut(Schema):
    id: str
    name: str
    kind: str
    url: str


class WordSummaryOut(Schema):
    id: str
    thai: str
    roman: str
    tone: str
    en: str
    definition: str
    clusterTags: list[ClusterTagOut]
    typeTags: list[str]
    pct: int


class WordOut(WordSummaryOut):
    audioUrl: Optional[str] = None
    accepted: list[str]
    explanation: str
    thaiAlt: list[ThaiAltOut]
    engAlt: list[str]
    userSyns: list[str]
    components: list[WordRefOut]
    compounds: list[WordRefOut]
    finalConsonant: Optional[str] = None
    examples: list[ExampleOut]
    syllables: list[SyllableOut]
    stats: StatsOut
    note: Optional[str] = None
    dictionaries: list[DictionaryLinkOut]


# ── querysets ────────────────────────────────────────────────────────────────

def summary_queryset():
    return Word.objects.filter(status=Word.Status.PUBLISHED).prefetch_related("clusters", "type_tags")


def detail_queryset():
    return summary_queryset().prefetch_related(
        "examples", "thai_alternatives", "syllables",
        Prefetch("component_links", queryset=WordComponent.objects.select_related("component")),
        Prefetch("compound_links", queryset=WordComponent.objects.select_related("compound")),
    )


# ── builders ─────────────────────────────────────────────────────────────────

def _ref(w):
    return {"id": w.slug, "thai": w.thai, "en": w.display_gloss}


def progress_map(user, words):
    return {p.word_id: p for p in WordProgress.objects.filter(user=user, word__in=words)}


def summary(word, progress=None):
    return {
        "id": word.slug, "thai": word.thai, "roman": word.roman, "tone": word.tone,
        "en": word.display_gloss, "definition": word.definition,
        "clusterTags": [{"cluster": c.slug, "label": c.name} for c in word.clusters.all()],
        "typeTags": [t.name for t in word.type_tags.all()],
        "pct": progress.pct if progress else 0,
    }


def detail(word, user):
    progress = WordProgress.objects.filter(user=user, word=word).first()
    note = WordNote.objects.filter(user=user, word=word).values_list("text", flat=True).first()
    audio = {
        (a.base, a.tone): a.url
        for a in SyllableAudio.objects.filter(base__in=[base_roman(s.roman) for s in word.syllables.all()])
    }
    dictionaries = [
        {"id": ud.dictionary.slug, "name": ud.dictionary.name, "kind": ud.dictionary.kind,
         "url": ud.dictionary.url_for(word)}
        for ud in UserDictionary.objects.filter(user=user).select_related("dictionary")
    ]
    return {
        **summary(word, progress),
        "audioUrl": word.audio_url,
        "accepted": word.accepted,
        "explanation": word.explanation,
        "thaiAlt": [{"thai": a.thai, "en": a.en or None} for a in word.thai_alternatives.all()],
        "engAlt": word.eng_alt,
        "userSyns": list(UserSynonym.objects.filter(user=user, word=word).values_list("text", flat=True)),
        "components": [_ref(link.component) for link in word.component_links.all()],
        "compounds": [_ref(link.compound) for link in word.compound_links.all()
                      if link.compound.status == Word.Status.PUBLISHED],
        "finalConsonant": word.final_consonant or None,
        "examples": [{"thai": e.thai, "en": e.en} for e in word.examples.all()],
        "syllables": [
            {"thai": s.thai, "roman": s.roman, "tone": s.tone, "audioUrl": audio.get((s.base, s.tone)) or None}
            for s in word.syllables.all()
        ],
        "stats": progress.stats if progress else {"meaningCorrect": 0, "altReviewCorrect": 0},
        "note": note,
        "dictionaries": dictionaries,
    }


def cluster_pct(cluster_words, progress):
    """A cluster's progress: mean mastery of its published words (0 for words not started)."""
    if not cluster_words:
        return 0
    return round(sum(progress[w.id].pct if w.id in progress else 0 for w in cluster_words) / len(cluster_words))


def clusters_with_words():
    return Cluster.objects.prefetch_related(
        Prefetch("words", queryset=Word.objects.filter(status=Word.Status.PUBLISHED).order_by("id"))
    )
