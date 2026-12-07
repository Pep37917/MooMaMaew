"""Learner data is visible to admins only (editors have no permissions on this app)."""
from django.contrib import admin

from .models import AltReviewSubmission, ReviewAnswer, UserDictionary, UserSynonym, WordNote, WordProgress


@admin.register(WordProgress)
class WordProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "word", "pct", "interval_days", "ease", "reps", "lapses", "due_at")
    list_select_related = ("user", "word")
    search_fields = ("user__email", "word__slug", "word__thai")
    raw_id_fields = ("user", "word")


@admin.register(ReviewAnswer)
class ReviewAnswerAdmin(admin.ModelAdmin):
    list_display = ("created_at", "user", "word", "kind", "meaning", "tone", "correct", "scheduled")
    list_filter = ("kind", "correct", "scheduled")
    list_select_related = ("user", "word")
    search_fields = ("user__email", "word__slug")
    raw_id_fields = ("user", "word")

    def has_change_permission(self, request, obj=None):
        return False  # append-only log


admin.site.register(UserSynonym, raw_id_fields=("user", "word"))
admin.site.register(WordNote, raw_id_fields=("user", "word"))
admin.site.register(UserDictionary, raw_id_fields=("user",))
admin.site.register(AltReviewSubmission, raw_id_fields=("user", "prompt"), list_display=("created_at", "user", "prompt"))
