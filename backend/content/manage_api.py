"""
Back-office REST API under /api/manage — for the content team (editor role)
and admins. Same rules as the Django admin and the Excel import; use whichever
suits the job. Learners get 403.
"""
from typing import Literal, Optional

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError, Q
from django.shortcuts import get_object_or_404
from ninja import File, Form, Query, Router, Schema
from ninja.pagination import paginate
from ninja.files import UploadedFile
from pydantic import Field

from accounts.auth import JWTAuth
from config.errors import ApiError

from .api import MappedPage, Paged
from .importer import read_xlsx, run_import
from .models import (
    Cluster, Example, Syllable, SyllableAudio, ThaiAlternative, Tone, TypeTag, Word, WordComponent,
    base_roman,
)
from .validators import validate_audio


class EditorAuth(JWTAuth):
    """A valid access token AND permission to edit content (editor or admin)."""

    def authenticate(self, request, token):
        user = super().authenticate(request, token)
        if not user.has_perm("content.change_word"):
            raise ApiError(403, "forbidden", "Only editors and admins can manage content.")
        return user


router = Router(auth=EditorAuth(), tags=["manage"])


def _fail(field, message, status=422):
    raise ApiError(status, "validation_error", message, [{"field": field, "message": message}])


# ── clusters (categories) ────────────────────────────────────────────────────

class ClusterIn(Schema):
    id: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=50)
    name: str = Field(min_length=1, max_length=80)
    icon: str = Field("", max_length=16)
    sortOrder: int = 0
    accentFrom: str = "#C3CBD6"
    accentTo: str = "#AAB4C0"
    accentShadow: str = "rgba(0,0,0,0.2)"


class ClusterAdminOut(ClusterIn):
    wordCount: int


def _cluster_out(c):
    return {"id": c.slug, "name": c.name, "icon": c.icon, "sortOrder": c.sort_order, "accentFrom": c.accent_from,
            "accentTo": c.accent_to, "accentShadow": c.accent_shadow, "wordCount": c.words.count()}


def _cluster_fields(p):
    return {"name": p.name, "icon": p.icon, "sort_order": p.sortOrder, "accent_from": p.accentFrom,
            "accent_to": p.accentTo, "accent_shadow": p.accentShadow}


@router.get("/clusters", response=list[ClusterAdminOut])
def list_clusters(request):
    return [_cluster_out(c) for c in Cluster.objects.all()]


@router.post("/clusters", response={201: ClusterAdminOut})
def create_cluster(request, payload: ClusterIn):
    if Cluster.objects.filter(slug=payload.id).exists():
        _fail("id", f"Cluster '{payload.id}' already exists.", 409)
    return 201, _cluster_out(Cluster.objects.create(slug=payload.id, **_cluster_fields(payload)))


@router.put("/clusters/{cluster_id}", response=ClusterAdminOut)
def update_cluster(request, cluster_id: str, payload: ClusterIn):
    c = get_object_or_404(Cluster, slug=cluster_id)
    if payload.id != c.slug:
        _fail("id", "A cluster's id can't be changed.")
    for k, v in _cluster_fields(payload).items():
        setattr(c, k, v)
    c.save()
    return _cluster_out(c)


@router.delete("/clusters/{cluster_id}", response={204: None})
def delete_cluster(request, cluster_id: str):
    """Deletes the cluster only. Its words stay; they just lose this tag."""
    get_object_or_404(Cluster, slug=cluster_id).delete()
    return 204, None


@router.get("/type-tags", response=list[str])
def list_type_tags(request):
    return list(TypeTag.objects.values_list("name", flat=True))


# ── words ────────────────────────────────────────────────────────────────────

class PairIn(Schema):
    thai: str = Field(min_length=1)
    en: str = ""


class SyllableIn(Schema):
    thai: str = Field(min_length=1, max_length=20)
    roman: str = Field(min_length=1, max_length=30)
    tone: Tone


class WordIn(Schema):
    """Same fields as a word in the app (and as the Excel template)."""
    id: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=80)
    thai: str = Field(min_length=1, max_length=100)
    roman: str = Field(min_length=1, max_length=120)
    tone: Tone
    definition: str = Field(min_length=1, max_length=120)
    en: str = Field("", max_length=200)
    accepted: list[str] = []
    engAlt: list[str] = []
    explanation: str = ""
    clusters: list[str] = Field(min_length=1)
    typeTags: list[str] = []
    finalConsonant: str = Field("", max_length=2)
    components: list[str] = []
    examples: list[PairIn] = []
    thaiAlt: list[PairIn] = []
    syllables: list[SyllableIn] = []
    status: Literal["draft", "published"] = "draft"


class WordAdminOut(WordIn):
    audioUrl: Optional[str] = None
    updatedAt: str


class WordRowOut(Schema):
    id: str
    thai: str
    roman: str
    definition: str
    status: str
    hasAudio: bool
    updatedAt: str


def _clean_list(values):
    out = []
    for v in values:
        v = v.strip()
        if v and v not in out:
            out.append(v)
    return out


def _word_out(w):
    return {
        "id": w.slug, "thai": w.thai, "roman": w.roman, "tone": w.tone, "definition": w.definition,
        "en": w.gloss, "accepted": w.accepted, "engAlt": w.eng_alt, "explanation": w.explanation,
        "clusters": [c.slug for c in w.clusters.all()], "typeTags": [t.name for t in w.type_tags.all()],
        "finalConsonant": w.final_consonant,
        "components": [l.component.slug for l in w.component_links.select_related("component")],
        "examples": [{"thai": e.thai, "en": e.en} for e in w.examples.all()],
        "thaiAlt": [{"thai": a.thai, "en": a.en} for a in w.thai_alternatives.all()],
        "syllables": [{"thai": s.thai, "roman": s.roman, "tone": s.tone} for s in w.syllables.all()],
        "status": w.status, "audioUrl": w.audio_url, "updatedAt": w.updated_at.isoformat(),
    }


def _save_word(word, p):
    """Validate references, then write the word and replace all its child rows."""
    clusters = {c.slug: c for c in Cluster.objects.filter(slug__in=p.clusters)}
    for c in p.clusters:
        if c not in clusters:
            _fail("clusters", f"Unknown cluster '{c}'.")
    tags = {t.name: t for t in TypeTag.objects.filter(name__in=p.typeTags)}
    for t in p.typeTags:
        if t not in tags:
            _fail("typeTags", f"Unknown type tag '{t}'.")
    comp_ids = _clean_list(p.components)
    if p.id in comp_ids:
        _fail("components", "A word cannot be its own component.")
    components = {w.slug: w for w in Word.objects.filter(slug__in=comp_ids)}
    for c in comp_ids:
        if c not in components:
            _fail("components", f"Unknown word id '{c}'.")

    word.slug, word.thai, word.roman, word.tone = p.id, p.thai.strip(), p.roman.strip(), p.tone
    word.definition, word.gloss = p.definition.strip(), p.en.strip()
    word.accepted, word.eng_alt = _clean_list(p.accepted), _clean_list(p.engAlt)
    word.explanation, word.final_consonant, word.status = p.explanation, p.finalConsonant.strip(), p.status
    try:
        word.full_clean(exclude=["audio"])
    except DjangoValidationError as e:
        raise ApiError(422, "validation_error", "Some fields are invalid.",
                       [{"field": f, "message": m} for f, ms in e.message_dict.items() for m in ms])
    with transaction.atomic():
        word.save()
        word.clusters.set(clusters.values())
        word.type_tags.set(tags.values())
        word.component_links.all().delete()
        WordComponent.objects.bulk_create([WordComponent(compound=word, component=components[c], position=i)
                                           for i, c in enumerate(comp_ids, 1)])
        word.examples.all().delete()
        Example.objects.bulk_create([Example(word=word, thai=e.thai, en=e.en, position=i)
                                     for i, e in enumerate(p.examples, 1)])
        word.thai_alternatives.all().delete()
        ThaiAlternative.objects.bulk_create([ThaiAlternative(word=word, thai=a.thai, en=a.en, position=i)
                                             for i, a in enumerate(p.thaiAlt, 1)])
        word.syllables.all().delete()
        Syllable.objects.bulk_create([Syllable(word=word, thai=s.thai, roman=s.roman, tone=s.tone, position=i)
                                      for i, s in enumerate(p.syllables, 1)])
    return word


def _word(word_id):
    return get_object_or_404(Word.objects.prefetch_related("clusters", "type_tags", "examples",
                                                           "thai_alternatives", "syllables"), slug=word_id)


class WordAdminFilters(Schema):
    q: Optional[str] = None
    status: Optional[Literal["draft", "published"]] = None
    cluster: Optional[str] = None


@router.get("/words", response=list[WordRowOut])
@paginate(Paged)
def list_words(request, filters: Query[WordAdminFilters]):
    """All words including drafts. ?q= searches id, Thai, romanization and meaning."""
    qs = Word.objects.order_by("slug")
    if filters.q:
        t = filters.q.strip()
        qs = qs.filter(Q(slug__icontains=t) | Q(thai__icontains=t) | Q(roman__icontains=t) | Q(definition__icontains=t))
    if filters.status:
        qs = qs.filter(status=filters.status)
    if filters.cluster:
        qs = qs.filter(clusters__slug=filters.cluster).distinct()
    return MappedPage(qs, lambda w: {"id": w.slug, "thai": w.thai, "roman": w.roman, "definition": w.definition,
                                     "status": w.status, "hasAudio": bool(w.audio),
                                     "updatedAt": w.updated_at.isoformat()})


@router.get("/words/{word_id}", response=WordAdminOut)
def get_word(request, word_id: str):
    return _word_out(_word(word_id))


@router.post("/words", response={201: WordAdminOut})
def create_word(request, payload: WordIn):
    if Word.objects.filter(slug=payload.id).exists():
        _fail("id", f"Word '{payload.id}' already exists.", 409)
    return 201, _word_out(_save_word(Word(), payload))


@router.put("/words/{word_id}", response=WordAdminOut)
def update_word(request, word_id: str, payload: WordIn):
    """Replaces the whole word, including its examples, alternatives, syllables and components."""
    word = _word(word_id)
    if payload.id != word.slug:
        _fail("id", "A word's id can't be changed — learner progress is stored against it.")
    return _word_out(_save_word(word, payload))


@router.delete("/words/{word_id}", response={204: None})
def delete_word(request, word_id: str):
    """
    Deletes the word and every learner's progress on it. Refused while another
    word lists it as a component. Prefer moving it back to draft.
    """
    word = get_object_or_404(Word, slug=word_id)
    try:
        word.delete()
    except ProtectedError:
        users = ", ".join(sorted({l.compound.slug for l in word.compound_links.select_related("compound")}))
        raise ApiError(409, "in_use", f"'{word_id}' is a component of: {users}. Remove it there first.")
    return 204, None


# ── audio ────────────────────────────────────────────────────────────────────

class AudioOut(Schema):
    audioUrl: Optional[str] = None


def _check_audio(file):
    try:
        validate_audio(file)
    except DjangoValidationError as e:
        _fail("file", e.messages[0])


@router.post("/words/{word_id}/audio", response=AudioOut)
def upload_word_audio(request, word_id: str, file: File[UploadedFile]):
    """Whole-word pronunciation. multipart/form-data with `file`; mp3/m4a/wav/ogg/webm, max 5 MB."""
    word = get_object_or_404(Word, slug=word_id)
    _check_audio(file)
    old = word.audio.name if word.audio else None
    word.audio.save(file.name, file, save=True)
    if old and old != word.audio.name:
        word.audio.storage.delete(old)
    return {"audioUrl": word.audio_url}


@router.delete("/words/{word_id}/audio", response={204: None})
def delete_word_audio(request, word_id: str):
    word = get_object_or_404(Word, slug=word_id)
    if word.audio:
        word.audio.delete(save=True)
    return 204, None


class SyllableAudioOut(Schema):
    base: str
    tone: str
    audioUrl: Optional[str] = None


@router.post("/syllable-audio", response=SyllableAudioOut)
def upload_syllable_audio(request, base: Form[str], tone: Form[Tone], file: File[UploadedFile]):
    """
    Recording of one syllable in one tone — what the tone quiz plays. `base` is
    the romanization without tone marks (dtuu); marks are stripped if sent.
    Uploading again replaces the old recording.
    """
    _check_audio(file)
    base = base_roman(base)
    if not base:
        _fail("base", "Required.")
    rec, _ = SyllableAudio.objects.get_or_create(base=base, tone=tone)
    old = rec.file.name if rec.file else None
    rec.file.save(file.name, file, save=True)
    if old and old != rec.file.name:
        rec.file.storage.delete(old)
    return {"base": rec.base, "tone": rec.tone, "audioUrl": rec.url}


class NeededOut(Schema):
    base: str
    tone: str
    example: str = Field(description="One syllable in the word bank spelled this way.")
    recorded: bool


class AudioPlanOut(Schema):
    distinctSyllables: int
    needed: int
    recorded: int
    missing: int
    items: list[NeededOut]


@router.get("/syllable-audio/plan", response=AudioPlanOut)
def audio_plan(request, includeDecoys: bool = Query(False, description="Also count every other tone of each syllable (tone-quiz decoys).")):
    """
    How many recordings the word bank needs, counted in distinct syllable + tone
    pairs (architecture doc 3.1) — the number to book studio time against.
    """
    seen = {}
    for s in Syllable.objects.filter(word__status=Word.Status.PUBLISHED).order_by("id"):
        seen.setdefault((s.base, s.tone), s.thai)
    pairs = dict(seen)
    if includeDecoys:
        for base, _ in list(seen):
            for t in Tone.values:
                pairs.setdefault((base, t), "")
    have = {(a.base, a.tone) for a in SyllableAudio.objects.all() if a.url}
    items = [{"base": b, "tone": t, "example": ex, "recorded": (b, t) in have} for (b, t), ex in sorted(pairs.items())]
    recorded = sum(i["recorded"] for i in items)
    return {"distinctSyllables": len({b for b, _ in seen}), "needed": len(items), "recorded": recorded,
            "missing": len(items) - recorded, "items": items}


# ── Excel import ─────────────────────────────────────────────────────────────

class ImportErrorOut(Schema):
    sheet: str
    row: Optional[int] = None
    column: Optional[str] = None
    message: str


class ImportOut(Schema):
    ok: bool
    applied: bool
    created: dict
    updated: dict
    errors: list[ImportErrorOut]


@router.post("/import", response=ImportOut)
def import_words(request, file: File[UploadedFile], dryRun: Form[bool] = True, publish: Form[bool] = False):
    """
    Upload the Excel template. With dryRun (default) nothing is saved — check the
    report, then send again with dryRun=false. All-or-nothing, like the admin page.
    """
    if not file.name.lower().endswith(".xlsx"):
        _fail("file", "Upload the .xlsx template.")
    try:
        sheets = read_xlsx(file)
    except Exception:
        _fail("file", "Could not read this file as an Excel workbook.")
    try:
        report = run_import(sheets, dry_run=dryRun, publish=publish)
    except IntegrityError as e:  # e.g. a race with another editor
        raise ApiError(409, "conflict", f"Import clashed with another change: {e}")
    return {"ok": report.ok, "applied": report.applied, "created": report.created, "updated": report.updated,
            "errors": [{"sheet": s, "row": r, "column": c, "message": m} for s, r, c, m in report.errors]}
