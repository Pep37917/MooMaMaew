"""
Content: the word bank, shared by every learner and edited by the content team.

Mirrors the schema documented in the frontend's src/data/words.js, minus the
per-learner fields (pct, stats, note, userSyns, dictionaries), which live in
the `learning` app. Column-for-column it matches the Excel import template in
docs/import-template/.
"""
import unicodedata

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from .validators import validate_audio

slug_validator = RegexValidator(
    r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
    "Lowercase letters, digits and single hyphens only, e.g. tuyen or nam-yen.",
)


def public_media_url(field_file):
    """Absolute URL for an uploaded file, or None."""
    if not field_file:
        return None
    return settings.MEDIA_PUBLIC_URL.rstrip("/") + "/" + field_file.name


class Tone(models.TextChoices):
    MID = "mid", "Mid"
    LOW = "low", "Low"
    FALLING = "falling", "Falling"
    HIGH = "high", "High"
    RISING = "rising", "Rising"


class Cluster(models.Model):
    """A topic group (Work, Food, Travel…). Rendered as an orb on /clusters."""

    slug = models.SlugField(max_length=50, unique=True, validators=[slug_validator])
    name = models.CharField(max_length=80)
    icon = models.CharField(max_length=16, blank=True, help_text="One emoji.")
    sort_order = models.PositiveSmallIntegerField(default=0)
    # Design settings, edited in the admin rather than imported.
    accent_from = models.CharField(max_length=9, default="#C3CBD6")
    accent_to = models.CharField(max_length=9, default="#AAB4C0")
    accent_shadow = models.CharField(max_length=40, default="rgba(0,0,0,0.2)")

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class TypeTag(models.Model):
    """Part of speech / register chip: Noun, Verb, Common Use, Slang…"""

    name = models.CharField(max_length=40, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Word(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    # Identity
    slug = models.SlugField(
        max_length=80, unique=True, validators=[slug_validator],
        help_text="Stable key used by the import file and the API. Never change it once learners exist.",
    )
    thai = models.CharField(max_length=100)
    roman = models.CharField(max_length=120, help_text="e.g. dtûu-yen")
    tone = models.CharField(max_length=8, choices=Tone.choices, help_text="Tone of the first syllable.")

    # Meaning
    definition = models.CharField(max_length=120, help_text="Single short primary meaning; always accepted.")
    gloss = models.CharField(max_length=200, blank=True, help_text="Display gloss (frontend `en`). Falls back to definition.")
    accepted = models.JSONField(default=list, blank=True, help_text="Other English answers the quiz accepts.")
    eng_alt = models.JSONField(default=list, blank=True, help_text="Other English renderings.")
    explanation = models.TextField(blank=True)

    # Classification
    clusters = models.ManyToManyField(Cluster, related_name="words", blank=True)
    type_tags = models.ManyToManyField(TypeTag, related_name="words", blank=True)
    final_consonant = models.CharField(max_length=2, blank=True, help_text="ตัวสะกด, empty for an open syllable.")
    audio = models.FileField(upload_to="audio/words/", blank=True, validators=[validate_audio],
                             help_text="Whole-word pronunciation. mp3/m4a/wav/ogg, max 5 MB.")

    # Words this one is built from, in order: ตู้เย็น → ตู้, เย็น.
    # The reverse ("longer words built from this one") is Word.compounds.
    components = models.ManyToManyField(
        "self", through="WordComponent", symmetrical=False, related_name="compounds", blank=True,
    )

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["slug"]
        indexes = [models.Index(fields=["thai"]), models.Index(fields=["status"])]

    def __str__(self):
        return f"{self.thai} ({self.slug})"

    @property
    def display_gloss(self):
        return self.gloss or self.definition

    @property
    def audio_url(self):
        return public_media_url(self.audio)

    def accepted_meanings(self):
        """Same list as the frontend's acceptedMeanings() in words.js."""
        return [s.strip().lower() for s in [self.definition, *self.accepted] if s and s.strip()]


class WordComponent(models.Model):
    compound = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="component_links")
    component = models.ForeignKey(Word, on_delete=models.PROTECT, related_name="compound_links")
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(fields=["compound", "position"], name="unique_component_position"),
            models.CheckConstraint(condition=~models.Q(compound=models.F("component")), name="component_not_self"),
        ]


class Example(models.Model):
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="examples")
    thai = models.TextField()
    en = models.TextField()
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["word", "position"]


class ThaiAlternative(models.Model):
    """Editor-curated Thai synonym (frontend `thaiAlt`)."""

    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="thai_alternatives")
    thai = models.CharField(max_length=100)
    en = models.CharField(max_length=120, blank=True)
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["word", "position"]


def base_roman(roman):
    """Strip tone diacritics: 'dtûu' → 'dtuu'. The same base in 5 tones shares one audio set."""
    decomposed = unicodedata.normalize("NFD", roman.strip().lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


class Syllable(models.Model):
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="syllables")
    position = models.PositiveSmallIntegerField()
    thai = models.CharField(max_length=20)
    roman = models.CharField(max_length=30)
    tone = models.CharField(max_length=8, choices=Tone.choices)

    class Meta:
        ordering = ["word", "position"]
        constraints = [models.UniqueConstraint(fields=["word", "position"], name="unique_syllable_position")]

    @property
    def base(self):
        return base_roman(self.roman)


class SyllableAudio(models.Model):
    """
    One recording per (syllable base, tone) — architecture doc 3.1: audio is keyed by
    syllable and tone, not by word, so tone-quiz decoys can reuse it. Files live in
    object storage behind a CDN; only the URL is stored here.
    """

    base = models.CharField(max_length=30, help_text="Romanization without tone marks, e.g. dtuu")
    tone = models.CharField(max_length=8, choices=Tone.choices)
    file = models.FileField(upload_to="audio/syllables/", blank=True, validators=[validate_audio],
                            help_text="Upload a recording, or give an external URL below.")
    audio_url = models.URLField(blank=True, help_text="External recording (used only if no file is uploaded).")

    @property
    def url(self):
        return public_media_url(self.file) or self.audio_url or None

    class Meta:
        ordering = ["base", "tone"]
        constraints = [models.UniqueConstraint(fields=["base", "tone"], name="unique_syllable_audio")]

    def __str__(self):
        return f"{self.base} ({self.tone})"


class Dictionary(models.Model):
    """
    An external dictionary a learner can open a word in (frontend `dictionaries[]`).
    The architecture doc notes the current chips carry no URL; url_template fixes that.
    Which learners see which dictionary is in learning.UserDictionary.
    """

    class Kind(models.TextChoices):
        GOOGLE = "google", "Google"
        GENERIC = "generic", "Generic"

    slug = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=80)
    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.GENERIC, help_text="Selects the icon.")
    url_template = models.CharField(
        max_length=300, help_text="Use {thai} where the word goes, e.g. https://dict.longdo.com/search/{thai}",
    )

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "dictionaries"

    def __str__(self):
        return self.name

    def url_for(self, word):
        from urllib.parse import quote

        return self.url_template.replace("{thai}", quote(word.thai))


class AltPrompt(models.Model):
    """
    An Alternative Review prompt: an image the learner describes by typing Thai
    words one at a time (frontend PROMPTS in AlternativeReviewSession.jsx).
    """

    slug = models.SlugField(max_length=80, unique=True, validators=[slug_validator])
    image_url = models.URLField(blank=True, help_text="Image in object storage / CDN.")
    art = models.CharField(max_length=40, blank=True, help_text="Legacy key into the frontend's inline SVG registry.")
    required = models.PositiveSmallIntegerField(default=3, help_text="Words the learner must submit before moving on.")
    tip = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=Word.Status.choices, default=Word.Status.DRAFT)

    class Meta:
        ordering = ["slug"]

    def __str__(self):
        return self.slug


class AltPromptGroup(models.Model):
    """A word-type group of recognized words for a prompt, e.g. Adjective: เขียว, ใหญ่."""

    prompt = models.ForeignKey(AltPrompt, on_delete=models.CASCADE, related_name="groups")
    key = models.SlugField(max_length=40, help_text="e.g. noun, adjective, slang")
    category = models.CharField(max_length=40, help_text="Label shown, e.g. Adjective")
    color = models.CharField(max_length=9, default="#B678E0")
    words = models.ManyToManyField(Word, related_name="alt_prompt_groups")
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["prompt", "position"]


class AltPromptSolution(models.Model):
    """Model answer shown on the evaluation page."""

    prompt = models.ForeignKey(AltPrompt, on_delete=models.CASCADE, related_name="solutions")
    thai = models.TextField()
    en = models.TextField()
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["prompt", "position"]


class Notice(models.Model):
    """A release-notes entry for the dashboard Notice Board."""

    version = models.CharField(max_length=20, unique=True)
    published_on = models.DateField()
    items = models.JSONField(default=list, help_text="List of short bullet strings.")
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-published_on"]

    def __str__(self):
        return self.version
