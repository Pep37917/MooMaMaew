import re
import tempfile
import uuid
from pathlib import Path

from django.contrib import admin, messages
from django.core.exceptions import PermissionDenied
from django.shortcuts import redirect, render
from django.urls import path

from .importer import ImportReport, read_xlsx, run_import
from .models import (
    AltPrompt, AltPromptGroup, AltPromptSolution, Notice,
    Cluster, Dictionary, Example, Syllable, SyllableAudio, ThaiAlternative, TypeTag, Word, WordComponent,
)

IMPORT_TMP = Path(tempfile.gettempdir()) / "moomamaew-imports"


class ExampleInline(admin.TabularInline):
    model = Example
    extra = 1


class ThaiAlternativeInline(admin.TabularInline):
    model = ThaiAlternative
    extra = 1


class SyllableInline(admin.TabularInline):
    model = Syllable
    extra = 1


class ComponentInline(admin.TabularInline):
    model = WordComponent
    fk_name = "compound"
    extra = 0
    autocomplete_fields = ("component",)
    verbose_name = "component (word this one is built from)"


@admin.register(Word)
class WordAdmin(admin.ModelAdmin):
    list_display = ("slug", "thai", "roman", "tone", "definition", "status", "updated_at")
    list_filter = ("status", "tone", "clusters", "type_tags")
    search_fields = ("slug", "thai", "roman", "definition", "gloss")
    filter_horizontal = ("clusters", "type_tags")
    inlines = (SyllableInline, ExampleInline, ThaiAlternativeInline, ComponentInline)
    actions = ("publish", "unpublish")
    change_list_template = "admin/content/word/change_list.html"

    def get_urls(self):
        return [
            path("import/", self.admin_site.admin_view(self.import_view), name="content_word_import"),
            *super().get_urls(),
        ]

    def import_view(self, request):
        """
        Two steps so the content team sees problems before anything is written:
        upload → dry-run report → "Import now" re-runs the same file for real.
        The uploaded file waits in a temp folder under a random token between steps.
        """
        if not (request.user.has_perm("content.add_word") and request.user.has_perm("content.change_word")):
            raise PermissionDenied
        context = {**self.admin_site.each_context(request), "opts": self.model._meta, "title": "Import words from Excel"}

        if request.method == "POST" and request.FILES.get("file"):
            upload = request.FILES["file"]
            if not upload.name.lower().endswith(".xlsx"):
                messages.error(request, "Please upload the .xlsx template.")
                return render(request, "admin/content/word/import.html", context)
            token = uuid.uuid4().hex
            IMPORT_TMP.mkdir(parents=True, exist_ok=True)
            with (IMPORT_TMP / f"{token}.xlsx").open("wb") as fh:
                for chunk in upload.chunks():
                    fh.write(chunk)
            report = self._run(token, dry_run=True)
            context.update(report=report, token=token, filename=upload.name)
            return render(request, "admin/content/word/import.html", context)

        if request.method == "POST" and request.POST.get("token"):
            token = request.POST["token"]
            if not re.fullmatch(r"[0-9a-f]{32}", token) or not (IMPORT_TMP / f"{token}.xlsx").exists():
                messages.error(request, "That upload has expired. Please choose the file again.")
                return redirect("admin:content_word_import")
            report = self._run(token, dry_run=False, publish=bool(request.POST.get("publish")))
            (IMPORT_TMP / f"{token}.xlsx").unlink(missing_ok=True)
            if report.ok:
                messages.success(request, " · ".join(report.as_text().splitlines()))
                return redirect("admin:content_word_changelist")
            context.update(report=report)

        return render(request, "admin/content/word/import.html", context)

    @staticmethod
    def _run(token, **kwargs):
        with (IMPORT_TMP / f"{token}.xlsx").open("rb") as fh:
            try:
                sheets = read_xlsx(fh)
            except Exception:  # not a readable workbook
                report = ImportReport(dry_run=True)
                report.error("File", None, None, "Could not read this file as an Excel workbook.")
                return report
        return run_import(sheets, **kwargs)
    fieldsets = (
        ("Identity", {"fields": ("slug", "thai", "roman", "tone", "status")}),
        ("Meaning", {"fields": ("definition", "gloss", "accepted", "eng_alt", "explanation")}),
        ("Classification", {"fields": ("clusters", "type_tags", "final_consonant")}),
    )

    @admin.action(description="Publish selected words")
    def publish(self, request, queryset):
        queryset.update(status=Word.Status.PUBLISHED)

    @admin.action(description="Move selected words back to draft")
    def unpublish(self, request, queryset):
        queryset.update(status=Word.Status.DRAFT)


@admin.register(Cluster)
class ClusterAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon", "sort_order")
    list_editable = ("sort_order",)
    search_fields = ("name", "slug")


@admin.register(TypeTag)
class TypeTagAdmin(admin.ModelAdmin):
    search_fields = ("name",)


@admin.register(SyllableAudio)
class SyllableAudioAdmin(admin.ModelAdmin):
    list_display = ("base", "tone", "audio_url")
    list_filter = ("tone",)
    search_fields = ("base",)


@admin.register(Dictionary)
class DictionaryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "kind", "url_template")


class AltPromptGroupInline(admin.StackedInline):
    model = AltPromptGroup
    extra = 0
    autocomplete_fields = ("words",)


class AltPromptSolutionInline(admin.TabularInline):
    model = AltPromptSolution
    extra = 1


@admin.register(AltPrompt)
class AltPromptAdmin(admin.ModelAdmin):
    list_display = ("slug", "required", "status")
    list_filter = ("status",)
    inlines = (AltPromptGroupInline, AltPromptSolutionInline)


@admin.register(Notice)
class NoticeAdmin(admin.ModelAdmin):
    list_display = ("version", "published_on", "is_published")
