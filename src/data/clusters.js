// ── placeholder data (replace with API fetch) ──
// e.g. useEffect(() => { fetch("/api/clusters").then(r => r.json()).then(setClusters) }, [])
// pos/size are all in % of the field container. Below `lg` the field is a square and the
// six slots sit on a tight hexagon (so nothing overlaps on narrow screens); at `lg`+ the
// field widens into a low band and posLg/sizeLg spread the same six slots out toward its
// edges, so orbs aren't left bunched up in the middle of a wide screen. Size is always a
// % of the field's *height* (with aspect-ratio locking width = height), so orbs stay
// perfectly circular even though the field itself isn't square at `lg`.
// `pct` (0–100), at both cluster level and per word in `words[]`, is the single source
// of truth for mastery tier — see src/utils/masteryTier.js's tierForPct() for the
// locked/novice/modest/refined/sunset bucketing (0%, then even 25% steps) shared by
// the clusters overview (ClustersPage.jsx, ClusterOrb.jsx), the cluster-detail word
// garden (ClusterWordsPage.jsx), and DictionaryPage's own per-word badge. A cluster's
// pct of exactly 0 doubles as its "not yet unlocked" gate.
export const CLUSTERS = [
  { id: "work",    name: "Work",    icon: "💼", pct: 95,
    accent: { from: "#E8607E", to: "#C43E5E", shadow: "rgba(196,62,94,0.45)" },
    pos: { top: "10%", left: "50%" }, size: 20,
    posLg: { top: "25%", left: "24%" }, sizeLg: 47,
    words: [
      { id: "w1", thai: "งาน",         en: "work",      pct: 80 },
      { id: "w2", thai: "บริษัท",      en: "company",   pct: 70 },
      { id: "w3", thai: "เงินเดือน",   en: "salary",    pct: 55 },
      { id: "w4", thai: "ประชุม",      en: "meeting",   pct: 40 },
      { id: "w5", thai: "เพื่อนร่วมงาน", en: "colleague", pct: 65 },
      { id: "w6", thai: "ลาออก",       en: "resign",    pct: 30 },
      { id: "w7", thai: "โบนัส",       en: "bonus",     pct: 0 },
      { id: "w8", thai: "สัมภาษณ์",    en: "interview", pct: 0 },
    ] },
  { id: "school",  name: "School",  icon: "🎒", pct: 100,
    accent: { from: "#8FD46A", to: "#4E9A46", shadow: "rgba(78,154,70,0.4)" },
    pos: { top: "28%", left: "85%" }, size: 26,
    posLg: { top: "50%", left: "4%" }, sizeLg: 44,
    words: [
      { id: "s1", thai: "โรงเรียน", en: "school",    pct: 100 },
      { id: "s2", thai: "ครู",       en: "teacher",   pct: 100 },
      { id: "s3", thai: "การบ้าน",   en: "homework",  pct: 95 },
      { id: "s4", thai: "สอบ",       en: "exam",      pct: 100 },
      { id: "s5", thai: "ห้องเรียน", en: "classroom", pct: 100 },
      { id: "s6", thai: "เพื่อน",    en: "friend",    pct: 100 },
    ] },
  { id: "general", name: "General", icon: "🧩", pct: 74,
    accent: { from: "#B39DDB", to: "#7E57C2", shadow: "rgba(126,87,194,0.4)" },
    pos: { top: "72%", left: "85%" }, size: 26,
    posLg: { top: "25%", left: "76%" }, sizeLg: 39,
    words: [
      { id: "g1", thai: "คำถาม",    en: "question", pct: 60 },
      { id: "g2", thai: "คำตอบ",    en: "answer",   pct: 50 },
      { id: "g3", thai: "ตัวอย่าง", en: "example",  pct: 40 },
      { id: "g4", thai: "ความหมาย", en: "meaning",  pct: 65 },
      { id: "g5", thai: "ประโยค",   en: "sentence", pct: 55 },
      { id: "g6", thai: "ไวยากรณ์", en: "grammar",  pct: 35 },
      { id: "g7", thai: "คำสรรพนาม", en: "pronoun",  pct: 0 },
    ] },
  { id: "food",    name: "Food",    icon: "🍜", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "90%", left: "50%" }, size: 20,
    posLg: { top: "50%", left: "96%" }, sizeLg: 41, words: [] },
  { id: "travel",  name: "Travel",  icon: "✈️", pct: 45,
    accent: { from: "#6FD6D0", to: "#2E9E97", shadow: "rgba(46,158,151,0.4)" },
    pos: { top: "72%", left: "15%" }, size: 26,
    posLg: { top: "75%", left: "76%" }, sizeLg: 48,
    words: [
      { id: "t1", thai: "เดินทาง", en: "travel",   pct: 50 },
      { id: "t2", thai: "สนามบิน", en: "airport",  pct: 40 },
      { id: "t3", thai: "ตั๋ว",     en: "ticket",    pct: 35 },
      { id: "t4", thai: "หนังสือเดินทาง", en: "passport", pct: 45 },
      { id: "t5", thai: "โรงแรม",  en: "hotel",     pct: 55 },
      { id: "t6", thai: "แผนที่",  en: "map",       pct: 30 },
    ] },
  { id: "family",  name: "Family",  icon: "👨‍👩‍👧", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "28%", left: "15%" }, size: 26,
    posLg: { top: "75%", left: "24%" }, sizeLg: 41, words: [] },
];
