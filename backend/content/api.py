from typing import Optional

from django.db.models import Q
from django.shortcuts import get_object_or_404
from ninja import Field, Query, Router, Schema
from ninja.pagination import PaginationBase, paginate

from accounts.auth import jwt_auth

from . import serializers as s
from .models import Cluster, Dictionary, Tone

router = Router(tags=["words"], auth=jwt_auth)


class WordFilters(Schema):
    q: Optional[str] = None
    cluster: Optional[str] = None
    tone: Optional[Tone] = None


class Paged(PaginationBase):
    """?page=1&pageSize=50 → {items, count}. pageSize capped at 200."""

    class Input(Schema):
        page: int = 1
        pageSize: int = 50

    def paginate_queryset(self, queryset, pagination, request, **params):
        size = max(1, min(pagination.pageSize, 200))
        offset = (max(1, pagination.page) - 1) * size
        return {"items": queryset[offset:offset + size], "count": queryset.count()}


@router.get("/words", response=list[s.WordSummaryOut])
@paginate(Paged)
def list_words(request, filters: Query[WordFilters]):
    """The Dictionary / Word Index: search (Thai, romanization, meaning), filter by cluster or tone, paged."""
    qs = s.summary_queryset().order_by("slug")
    if filters.q:
        term = filters.q.strip()
        qs = qs.filter(Q(thai__icontains=term) | Q(roman__icontains=term) | Q(definition__icontains=term)
                       | Q(gloss__icontains=term) | Q(slug__icontains=term))
    if filters.cluster:
        qs = qs.filter(clusters__slug=filters.cluster)
    if filters.tone:
        qs = qs.filter(tone=filters.tone)
    return _SummaryList(qs.distinct(), request.auth)


class MappedPage:
    """A queryset the paginator can count and slice; only the requested page is serialized."""

    def __init__(self, qs, serialize):
        self.qs, self.serialize = qs, serialize

    def count(self):
        return self.qs.count()

    def __getitem__(self, item):
        return [self.serialize(w) for w in self.qs[item]]


class _SummaryList:
    """Lazily serializes only the requested page, with one progress query per page."""

    def __init__(self, qs, user):
        self.qs, self.user = qs, user

    def count(self):
        return self.qs.count()

    def __getitem__(self, item):
        words = list(self.qs[item])
        progress = s.progress_map(self.user, words)
        return [s.summary(w, progress.get(w.id)) for w in words]


@router.get("/words/{word_id}", response=s.WordOut)
def get_word(request, word_id: str):
    """Full entry for the dictionary subpage, with this learner's own data."""
    word = get_object_or_404(s.detail_queryset(), slug=word_id)
    return s.detail(word, request.auth)


# ── clusters ─────────────────────────────────────────────────────────────────

class ClusterWordOut(Schema):
    id: str
    thai: str
    en: str
    pct: int


class ClusterOut(Schema):
    id: str
    name: str
    icon: str
    pct: int
    started: bool = Field(description="True once any of its words has been introduced to this learner (unlocks the orb).")
    accent: dict
    wordCount: int


class ClusterDetailOut(ClusterOut):
    words: list[ClusterWordOut]


def _cluster(c, progress, with_words=False):
    words = list(c.words.all())
    out = {
        "id": c.slug, "name": c.name, "icon": c.icon,
        "pct": s.cluster_pct(words, progress),
        "started": any(w.id in progress for w in words),
        "accent": {"from": c.accent_from, "to": c.accent_to, "shadow": c.accent_shadow},
        "wordCount": len(words),
    }
    if with_words:
        out["words"] = [
            {"id": w.slug, "thai": w.thai, "en": w.display_gloss, "pct": progress[w.id].pct if w.id in progress else 0}
            for w in words
        ]
    return out


@router.get("/clusters", response=list[ClusterDetailOut], tags=["clusters"])
def list_clusters(request):
    """Every cluster with its words and this learner's progress (orb field + word preview)."""
    clusters = list(s.clusters_with_words())
    words = [w for c in clusters for w in c.words.all()]
    progress = s.progress_map(request.auth, words)
    return [_cluster(c, progress, with_words=True) for c in clusters]


@router.get("/clusters/{cluster_id}", response=ClusterDetailOut, tags=["clusters"])
def get_cluster(request, cluster_id: str):
    """Cluster detail / word garden."""
    c = get_object_or_404(s.clusters_with_words(), slug=cluster_id)
    progress = s.progress_map(request.auth, list(c.words.all()))
    return _cluster(c, progress, with_words=True)


# ── dictionaries catalogue ───────────────────────────────────────────────────

class DictionaryOut(Schema):
    id: str
    name: str
    kind: str


@router.get("/dictionaries", response=list[DictionaryOut], tags=["dictionaries"])
def list_dictionaries(request):
    """External dictionaries a learner can switch on (see PUT /me/dictionaries)."""
    return [{"id": d.slug, "name": d.name, "kind": d.kind} for d in Dictionary.objects.all()]
