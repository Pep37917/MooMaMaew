"""
Server-side answer grading. MUST stay identical to the frontend, which grades
locally for instant feedback (architecture doc 3.2b). The frontend has TWO
rules today, so there are two here:

  lesson  — src/components/reading/BatchReview.jsx meaningMatches():
            trim, lowercase, drop a leading "the/a/an", then accept if the typed
            text equals an accepted meaning OR contains one ("the forest" → forest).
  meaning — src/pages/ReviewSession.jsx: trim, lowercase, drop trailing . ! ?,
            then accept only an exact match.

Both sides are checked against the same cases in grading_cases.json; the
frontend should run that file in its own tests so the two can never drift.
"""
import re

LEADING_ARTICLE = re.compile(r"^(the|a|an)\s+")
TRAILING_PUNCT = re.compile(r"[.!?]+$")


def accepted_meanings(definition, accepted):
    """Same as acceptedMeanings() in src/data/words.js."""
    return [m.strip().lower() for m in [definition, *accepted] if m and m.strip()]


def lesson_meaning_ok(typed, meanings):
    nu = LEADING_ARTICLE.sub("", typed.strip().lower())
    if not nu:
        return False
    return any(nu == m or m in nu for m in meanings)


def review_meaning_ok(typed, meanings):
    return TRAILING_PUNCT.sub("", typed.strip().lower()) in meanings


def grade(kind, typed, tone, word):
    meanings = accepted_meanings(word.definition, word.accepted)
    rule = lesson_meaning_ok if kind == "lesson" else review_meaning_ok
    meaning_ok = rule(typed, meanings)
    tone_ok = tone == word.tone
    return {"meaningCorrect": meaning_ok, "toneCorrect": tone_ok, "correct": meaning_ok and tone_ok,
            "acceptedAnswers": meanings, "correctTone": word.tone}
