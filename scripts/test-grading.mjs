// Runs the shared grading cases against the frontend grader (src/utils/grading.js).
// The backend runs the same file in learning/tests_api.py, so the two can't drift.
import { readFileSync } from "node:fs";
import { acceptedList, lessonMatch, reviewMatch } from "../src/utils/grading.js";

const { cases } = JSON.parse(readFileSync(new URL("../backend/learning/grading_cases.json", import.meta.url)));
let failed = 0;
for (const c of cases) {
  const meanings = acceptedList(c.definition, c.accepted, c.synonyms ?? []);
  const match = (c.rule === "lesson" ? lessonMatch : reviewMatch)(c.typed, meanings);
  const ok = (match !== null) === c.expected && (!c.expected || (match === "typo") === Boolean(c.typo));
  if (!ok) {
    failed++;
    console.error(`FAIL ${c.rule} ${JSON.stringify(c.typed)} → ${match}, expected ${c.expected}${c.typo ? " (typo)" : ""}`);
  }
}
console.log(`${cases.length - failed}/${cases.length} grading cases pass`);
process.exit(failed ? 1 : 0);
