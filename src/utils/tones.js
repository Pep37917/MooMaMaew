// The five Thai tones, shared by every tone-picker quiz (batch reading review, meaning
// review). `label`/`thai` are only surfaced in aria-labels and the post-check reveal —
// never as visible option text — so the tone has to be identified by ear once real
// audio is wired up.
export const TONES = [
  { id: "mid", label: "Mid", thai: "สามัญ" },
  { id: "low", label: "Low", thai: "เอก" },
  { id: "falling", label: "Falling", thai: "โท" },
  { id: "high", label: "High", thai: "ตรี" },
  { id: "rising", label: "Rising", thai: "จัตวา" },
];
export const TONE_BY_ID = Object.fromEntries(TONES.map((t) => [t.id, t]));

// Fisher–Yates.
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
