"""
Server-side answer grading. MUST stay identical to the frontend's
src/utils/grading.js, which grades locally for instant feedback (architecture
doc 3.2b). Both are checked against the same cases in grading_cases.json
(backend: learning/tests.py, frontend: `npm run test:grading`).

Accepted answers = the word's meanings (meaning_1–3 in the import) plus the
learner's own synonyms for that word.

Two rules, as in the app:
  lesson  — forgiving: trim, lowercase, drop a leading "the/a/an"; accept an
            exact match, a typed phrase that contains an answer ("the forest"),
            or a near miss (below).
  meaning — trim, lowercase, drop trailing . ! ?; accept an exact match or a
            near miss.

Near miss (client decision, Dec 2026): small typos still count. Allowed edits
(a letter added, missing, wrong, or two letters swapped) depend on the length
of the accepted answer: up to 3 letters none, 4–5 letters 1, 6+ letters 2.
Very short words get none because one edit turns them into another word
(no → go, eat → cat).
"""
import re

LEADING_ARTICLE = re.compile(r"^(the|a|an)\s+")
TRAILING_PUNCT = re.compile(r"[.!?]+$")


def allowed_typos(answer):
    n = len(answer)
    return 0 if n <= 3 else 1 if n <= 5 else 2


def typo_distance(a, b, limit):
    """Edits between a and b (insert, delete, substitute, swap neighbours); stops early above limit."""
    if abs(len(a) - len(b)) > limit:
        return limit + 1
    prev2, prev = None, list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                cur[j] = min(cur[j], prev2[j - 2] + 1)
        if min(cur) > limit:
            return limit + 1
        prev2, prev = prev, cur
    return prev[-1]


def near_miss(typed, answer):
    limit = allowed_typos(answer)
    return limit > 0 and typo_distance(typed, answer, limit) <= limit


def accepted_meanings(definition, accepted, synonyms=()):
    """Word meanings first, then the learner's synonyms; trimmed, lowercased, de-duplicated."""
    out = []
    for m in [definition, *accepted, *synonyms]:
        m = (m or "").strip().lower()
        if m and m not in out:
            out.append(m)
    return out


def lesson_match(typed, meanings):
    """'exact', 'typo' or None."""
    nu = LEADING_ARTICLE.sub("", typed.strip().lower())
    if not nu:
        return None
    if any(nu == m or m in nu for m in meanings):
        return "exact"
    return "typo" if any(near_miss(nu, m) for m in meanings) else None


def review_match(typed, meanings):
    nu = TRAILING_PUNCT.sub("", typed.strip().lower())
    if not nu:
        return None
    if nu in meanings:
        return "exact"
    return "typo" if any(near_miss(nu, m) for m in meanings) else None


def lesson_meaning_ok(typed, meanings):
    return lesson_match(typed, meanings) is not None


def review_meaning_ok(typed, meanings):
    return review_match(typed, meanings) is not None


def grade(kind, typed, word, synonyms=()):
    meanings = accepted_meanings(word.definition, word.accepted, synonyms)
    match = (lesson_match if kind == "lesson" else review_match)(typed, meanings)
    return {"meaningCorrect": match is not None, "correct": match is not None, "typo": match == "typo",
            "acceptedAnswers": meanings}
