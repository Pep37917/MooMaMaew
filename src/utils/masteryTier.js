// Five-tier mastery scale shared by DictionaryPage and the word-cluster pages, driven
// entirely by a word's `pct` (0–100) so a word's badge always matches its underlying
// progress instead of being set independently (the old per-word `mastery` string used
// to drift out of sync with `pct` in the placeholder data).
// Colors trace a day-to-dusk arc that ends on the tier the name is built around:
// grey (not started) → morning blue → midday green → golden afternoon → sunset.
export const TIERS = {
  locked:  { label: "Locked",  from: "#C3CBD6", to: "#9AA4B0", icon: "🔒",     textColor: "#FFFFFF" },
  novice:  { label: "Novice",  from: "#9FD8EC", to: "#5B9FD6", icon: "🌱",     textColor: "#FFFFFF" },
  modest:  { label: "Modest",  from: "#8FD46A", to: "#4E9A46", icon: "🌿",     textColor: "#FFFFFF" },
  refined: { label: "Refined", from: "#F5C878", to: "#E2941E", icon: "✨",     textColor: "#FFFFFF" },
  sunset:  { label: "Sunset",  from: "#F7CE86", to: "#F2A961", icon: "sunset", textColor: "#B8532E" },
};

// locked (0%) → novice/modest/refined/sunset in even 25% steps, so hitting a quarter of
// a word's progress is always exactly one tier up from the last.
export function tierForPct(pct) {
  if (pct >= 100) return "sunset";
  if (pct >= 75) return "refined";
  if (pct >= 50) return "modest";
  if (pct > 0) return "novice";
  return "locked";
}
