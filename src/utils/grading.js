// Answer grading for instant feedback. MUST match the backend's
// learning/grading.py — both run the shared cases in
// backend/learning/grading_cases.json (`npm run test:grading` here).
//
// Accepted answers = the word's meanings plus the learner's own synonyms.
// lesson  — forgiving: drop a leading "the/a/an"; exact, contains an answer, or a near miss.
// meaning — drop trailing . ! ?; exact or a near miss.
// Near miss: small typos (a letter added, missing, wrong, or two swapped). Allowed edits by the
// answer's length: up to 3 letters none, 4–5 letters 1, 6+ letters 2 — very short words get none
// because one edit makes another word (no → go, eat → cat).

const LEADING_ARTICLE = /^(the|a|an)\s+/;
const TRAILING_PUNCT = /[.!?]+$/;

export function allowedTypos(answer) {
  const n = answer.length;
  return n <= 3 ? 0 : n <= 5 ? 1 : 2;
}

// Edits between a and b (insert, delete, substitute, swap neighbours); stops early above limit.
export function typoDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev2 = null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
      }
    }
    if (Math.min(...cur) > limit) return limit + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

const nearMiss = (typed, answer) => {
  const limit = allowedTypos(answer);
  return limit > 0 && typoDistance(typed, answer, limit) <= limit;
};

/** Meanings first, then synonyms; trimmed, lowercased, de-duplicated. */
export function acceptedList(definition, accepted = [], synonyms = []) {
  const out = [];
  for (const m of [definition, ...accepted, ...synonyms]) {
    const v = (m ?? "").trim().toLowerCase();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/** Everything a quiz accepts for this word, the learner's own synonyms included. */
export const acceptedMeanings = (word) => acceptedList(word.definition, word.accepted, word.userSyns);

/** "exact", "typo" or null. */
export function lessonMatch(typed, meanings) {
  const nu = typed.trim().toLowerCase().replace(LEADING_ARTICLE, "");
  if (!nu) return null;
  if (meanings.some((m) => nu === m || nu.includes(m))) return "exact";
  return meanings.some((m) => nearMiss(nu, m)) ? "typo" : null;
}

/** "exact", "typo" or null. */
export function reviewMatch(typed, meanings) {
  const nu = typed.trim().toLowerCase().replace(TRAILING_PUNCT, "");
  if (!nu) return null;
  if (meanings.includes(nu)) return "exact";
  return meanings.some((m) => nearMiss(nu, m)) ? "typo" : null;
}

/** The accepted answer nearest to what was typed — for "check the spelling: …" hints. */
export function closestAnswer(typed, meanings) {
  const nu = typed.trim().toLowerCase().replace(TRAILING_PUNCT, "").replace(LEADING_ARTICLE, "");
  let best = meanings[0];
  let bestD = Infinity;
  for (const m of meanings) {
    const d = typoDistance(nu, m, 50);
    if (d < bestD) [best, bestD] = [m, d];
  }
  return best;
}
