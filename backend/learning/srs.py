"""
Mastery stages and review scheduling — the rule the client approved (Dec 2026):

- Every word a learner has met sits on a stage from 0 to 5.
- A correct review moves it up one stage, a wrong one down one stage.
- The app shows the stage as a percentage: stage × 20 (0, 20, 40 … 100).
- Stage 5 is "Sunset": the word is learned and is not reviewed any more.

The higher the stage, the longer until the word comes back. The percentages
land on the frontend's tiers (src/utils/masteryTier.js) unchanged:
20–40 novice, 60 modest, 80 refined, 100 sunset.
"""
from datetime import timedelta

TOP_STAGE = 5          # Sunset
PCT_PER_STAGE = 20

# Days until the next review once a word is on a stage. Stage 0 (a word just
# introduced, or knocked all the way back) comes back the next day.
INTERVAL_DAYS = {0: 1, 1: 1, 2: 3, 3: 7, 4: 14}


def mastery_pct(stage):
    return max(0, min(TOP_STAGE, stage)) * PCT_PER_STAGE


def next_stage(stage, correct):
    return min(TOP_STAGE, stage + 1) if correct else max(0, stage - 1)


def next_due(now, stage):
    """When the word is due again, or None once it has reached Sunset."""
    if stage >= TOP_STAGE:
        return None
    return now + timedelta(days=INTERVAL_DAYS[stage])
