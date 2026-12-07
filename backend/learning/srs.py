"""
Spaced-repetition scheduling and the mastery percentage derived from it.

Architecture doc 3.2(a): the review interval (days) is the single source of
truth; the percentage the app shows is computed from it, never stored. The
curve is calibrated so the frontend's tier boundaries in
src/utils/masteryTier.js (1–49 novice, 50–74 modest, 75–99 refined,
100 sunset) need no change.

PROPOSAL — the constants below are a starting point for the client to approve.
"""
import math
from datetime import timedelta

# Interval (days) at which a word reaches 100% / the top tier.
TOP_TIER_DAYS = 180

STARTING_EASE = 2.5
MIN_EASE = 1.3
EASE_PENALTY = 0.2   # subtracted from ease on a wrong answer
EASE_BONUS = 0.05    # added on a correct answer

# The first correct answers step through fixed intervals before ease takes over.
LEARNING_STEPS_DAYS = (1, 3)


def mastery_pct(interval_days, reps):
    """
    0 for a word never answered correctly; otherwise 1–100 on a log curve of the
    interval. Roughly: 1 day ≈ 13%, 1 week ≈ 40%, 2 weeks ≈ 52%, 2 months ≈ 79%,
    180 days = 100%.
    """
    if reps <= 0 or interval_days <= 0:
        return 0
    pct = 100 * math.log1p(interval_days) / math.log1p(TOP_TIER_DAYS)
    return max(1, min(100, math.floor(pct)))


def schedule(*, interval_days, ease, reps, correct):
    """
    Return the new (interval_days, ease, reps) after one answer (SM-2 style).

    A wrong answer is neither a one-tier step down nor a reset to zero: the
    interval drops back to 1 day and ease falls, so the word comes back soon
    and grows more slowly afterwards.
    """
    if not correct:
        return 1.0, max(MIN_EASE, ease - EASE_PENALTY), reps

    reps += 1
    if reps <= len(LEARNING_STEPS_DAYS):
        new_interval = float(LEARNING_STEPS_DAYS[reps - 1])
    else:
        new_interval = round(max(interval_days, 1.0) * ease, 2)
    return new_interval, ease + EASE_BONUS, reps


def next_due(now, interval_days):
    return now + timedelta(days=interval_days)
