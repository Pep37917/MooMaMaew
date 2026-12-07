"""
GET /api/dashboard — everything the signed-in dashboard (src/pages/Dashboard.jsx)
needs in one request, in the same shapes as its placeholder state.

Not served yet, because their rules are not defined anywhere: `progressStats`
("you can understand 67% of conversations") and `milestones`. `reviewsTotal.
percentile` is null for the same reason.
"""
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from accounts.models import DailyActivity
from content import serializers as s
from content.models import Notice, Word

from .models import AltReviewSubmission, ReviewAnswer, WordProgress


def _runs(days, today):
    """(current streak ending today or yesterday, its first day, best streak) from a set of dates."""
    if not days:
        return 0, None, 0
    ordered = sorted(days)
    best = run = 1
    for a, b in zip(ordered, ordered[1:]):
        run = run + 1 if b - a == timedelta(days=1) else 1
        best = max(best, run)
    end = today if today in days else today - timedelta(days=1)
    current, start = 0, None
    while end in days:
        current, start = current + 1, end
        end -= timedelta(days=1)
    return current, start, best


def _accuracy(answers, since=None):
    qs = answers.filter(created_at__gte=since) if since else answers
    total = qs.count()
    return round(100 * qs.filter(correct=True).count() / total) if total else 0


def _local_days(qs):
    return {timezone.localdate(t) for t in qs.values_list("created_at", flat=True)}


def build(user):
    now = timezone.now()
    today = timezone.localdate()
    progress = {p.word_id: p for p in WordProgress.objects.filter(user=user).select_related("word")}

    # Clusters, with this learner's mean mastery.
    clusters = list(s.clusters_with_words())
    cluster_rows = []
    for c in clusters:
        words = list(c.words.all())
        cluster_rows.append((c, words, s.cluster_pct(words, progress)))
    started = sorted([r for r in cluster_rows if 0 < r[2] < 100], key=lambda r: -r[2])

    # Lessons
    from .api import due, unintroduced  # local import: api imports this module's siblings
    upcoming = list(unintroduced(user)[:4])
    lessons = {
        "remaining": unintroduced(user).count(),
        "clusters": [{"id": c.slug, "icon": c.icon, "name": c.name, "pct": pct} for c, _, pct in started[:3]],
        "upcomingWords": [
            {"id": w.slug, "thai": w.thai, "en": w.display_gloss,
             "dot": (w.clusters.all()[0].accent_to if w.clusters.all() else "#C3CBD6")}
            for w in upcoming
        ],
    }

    # Reviews
    scheduled = ReviewAnswer.objects.filter(user=user, scheduled=True)
    review_streak, _, _ = _runs(_local_days(scheduled), today)
    mistakes = sorted(
        (p for p in progress.values() if p.meaning_attempts >= 2 and p.meaning_correct < p.meaning_attempts
         and p.word.status == Word.Status.PUBLISHED),
        key=lambda p: (p.meaning_correct / p.meaning_attempts, -p.meaning_attempts),
    )[:3]
    reviews = {
        "remaining": due(user, now).count(),
        "streakDays": review_streak,
        "commonMistakes": [
            {"id": p.word.slug, "thai": p.word.thai, "en": p.word.display_gloss,
             "accuracy": p.stats["meaningCorrect"]} for p in mistakes
        ],
    }

    alt = AltReviewSubmission.objects.filter(user=user)
    alt_streak, _, _ = _runs(_local_days(alt), today)
    alt_today = alt.filter(created_at__date=today).count()
    alt_review = {"remaining": max(0, settings.ALT_REVIEWS_PER_DAY - alt_today), "streakDays": alt_streak}

    # Login streak — the last 5 days ending today.
    active = set(DailyActivity.objects.filter(user=user).values_list("day", flat=True))
    days, since, best = _runs(active, today)
    week = []
    for i in range(4, -1, -1):
        d = today - timedelta(days=i)
        week.append({"label": d.strftime("%a"), "date": d,
                     "state": "today" if d == today else ("done" if d in active else "missed")})
    login_streak = {"days": days, "bestStreak": best, "since": since, "weekDays": week}

    cluster_completion = {
        "completedCount": sum(1 for _, words, pct in cluster_rows if words and pct == 100),
        "totalCount": len(clusters),
        "clusters": [
            {"id": c.slug, "name": c.name, "icon": c.icon, "pct": pct,
             "words": [{"id": w.slug, "thai": w.thai, "en": w.display_gloss,
                        "pct": progress[w.id].pct if w.id in progress else 0} for w in words]}
            for c, words, pct in started[:3]
        ],
    }

    reviews_accuracy = {
        "week": _accuracy(scheduled, now - timedelta(days=7)),
        "month": _accuracy(scheduled, now - timedelta(days=30)),
        "year": _accuracy(scheduled, now - timedelta(days=365)),
        "allTime": _accuracy(scheduled),
    }

    tiers = {"novice": 0, "modest": 0, "refined": 0, "sunset": 0}
    for p in progress.values():
        pct = p.pct
        if pct >= 100:
            tiers["sunset"] += 1
        elif pct >= 75:
            tiers["refined"] += 1
        elif pct >= 50:
            tiers["modest"] += 1
        elif pct > 0:
            tiers["novice"] += 1

    return {
        "lessons": lessons,
        "reviews": reviews,
        "altReview": alt_review,
        "loginStreak": login_streak,
        "clusterCompletion": cluster_completion,
        "reviewsAccuracy": reviews_accuracy,
        "reviewsTotal": {
            "count": scheduled.filter(created_at__year=now.year).count(),
            "periodLabel": "year",
            "percentile": None,
        },
        "notices": [
            {"id": n.version, "version": n.version, "date": n.published_on, "items": n.items}
            for n in Notice.objects.filter(is_published=True)[:5]
        ],
        "wordsByTier": tiers,
    }
