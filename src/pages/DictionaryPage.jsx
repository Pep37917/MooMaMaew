import { useId, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUndo } from "../context/UndoContext.jsx";
import { TIERS, tierForPct } from "../utils/masteryTier.js";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Solid tag colors mirroring each cluster's accent on the Clusters page, so a word's
// cluster membership reads the same colour here as it does there.
const CLUSTER_COLORS = {
  school:  "#4E9A46",
  work:    "#C43E5E",
  general: "#7E57C2",
  travel:  "#2E9E97",
  food:    "#8A94A8",
  family:  "#8A94A8",
};

// Pastel tint cycle for the word-composition tiles — same palette as the Lessons
// panel's cluster badges, so a bit of color variety reads consistent app-wide.
const COMPOSITION_TINTS = [
  { bg: "#FCEAD1", dark: "#3A2C14" },
  { bg: "#DCEAFB", dark: "#152A3A" },
  { bg: "#FBE0E8", dark: "#341A22" },
  { bg: "#E1F3E2", dark: "#16301A" },
  { bg: "#F1E3FA", dark: "#2A1A38" },
];

// The eight Thai final-consonant classes (มาตราตัวสะกด). "Dead" syllables (คำตาย) end in a
// stop sound (k/p/t); "alive" syllables (คำเป็น) end in a sonorant (ng/n/m/y/w). A word is
// matched to the single class whose letters contain its final consonant (ตัวสะกด).
const CLAUSES = [
  { id: "kok",  label: "กก",   alive: false, letters: ["ก", "ข", "ค", "ฆ"] },
  { id: "kop",  label: "กบ",   alive: false, letters: ["บ", "ป", "พ", "ฟ", "ภ"] },
  { id: "kon",  label: "กน",   alive: true,  letters: ["น", "ญ", "ณ", "ร", "ล", "ฬ"] },
  { id: "kot",  label: "กด",   alive: false, letters: ["ด", "จ", "ช", "ซ", "ฎ", "ฏ", "ฐ", "ฑ", "ฒ", "ต", "ถ", "ท", "ธ", "ศ", "ษ", "ส"] },
  { id: "kong", label: "กง",   alive: true,  letters: ["ง"] },
  { id: "kom",  label: "กม",   alive: true,  letters: ["ม"] },
  { id: "koei", label: "เกย",  alive: true,  letters: ["ย"] },
  { id: "koew", label: "เกอว", alive: true,  letters: ["ว"] },
];

// ── placeholder dictionary (replace with API fetch keyed by word id) ──
// e.g. useEffect(() => { fetch(`/api/dictionary/${id}`).then(r => r.json()).then(setEntry) }, [id])
// finalConsonant is the word's ตัวสะกด, or null for an open syllable (no final consonant).
export const DICTIONARY = {
  yen: {
    id: "yen",
    thai: "เย็น",
    en: "cool / cold",
    roman: "yen",
    pct: 100,
    definition: "cold",
    clusterTags: [
      { cluster: "general", label: "General" },
      { cluster: "travel",  label: "Travel" },
    ],
    typeTags: ["Adjective", "Common Use"],
    thaiAlt: [{ thai: "หนาว" }],
    engAlt: "chilly, cool",
    userSyns: ["chilled"],
    explanation: "Describes a low temperature — of weather, an object, or a drink. “น้ำเย็น” is cold water, and a fridge is literally a “ตู้เย็น” (cold cabinet).",
    finalConsonant: "น",
    examples: [
      { thai: "วันนี้อากาศเย็นมาก",         en: "The weather is very cold today" },
      { thai: "ขอน้ำเย็นแก้วนึงครับ",       en: "Can I get a glass of cold water, please" },
      { thai: "ห้องนี้แอร์เย็นเกินไป",       en: "The AC in this room is too cold" },
    ],
    // 5 words built from this one — picked at random each day (placeholder: static for now).
    compositions: [
      { id: "tuyen",    thai: "ตู้เย็น",   en: "Fridge" },
      { id: "namyen",   thai: "น้ำเย็น",   en: "Cold water" },
      { id: "hongyen",  thai: "ห้องเย็น",  en: "Cold room" },
      { id: "jaiyen",   thai: "ใจเย็น",    en: "Calm, cool-hearted" },
      { id: "akatyen",  thai: "อากาศเย็น", en: "Cool weather" },
    ],
    stats: { meaningCorrect: 82, altReviewCorrect: 64 },
  },
  tu: {
    id: "tu",
    thai: "ตู้",
    en: "cabinet / cupboard",
    roman: "dtûu",
    pct: 45,
    definition: "cabinet",
    clusterTags: [
      { cluster: "work",   label: "Work" },
      { cluster: "school", label: "School" },
    ],
    typeTags: ["Noun"],
    thaiAlt: [{ thai: "ตู้เก็บของ" }],
    engAlt: "cupboard, locker",
    userSyns: [],
    explanation: "A boxy piece of furniture with doors or drawers for storing things. Combined with เย็น (cold) it forms “ตู้เย็น”, a fridge.",
    finalConsonant: null,
    examples: [
      { thai: "ช่วยเก็บจานเข้าตู้ด้วย",       en: "Please put the plates back in the cabinet" },
      { thai: "กุญแจตู้อยู่ไหน",             en: "Where's the key to the cabinet" },
      { thai: "ตู้ใบนี้ใหญ่เกินไปสำหรับห้อง", en: "This cabinet is too big for the room" },
    ],
    // 5 words built from this one — picked at random each day (placeholder: static for now).
    compositions: [
      { id: "tuyen",       thai: "ตู้เย็น",     en: "Fridge" },
      { id: "tuseuapha",   thai: "ตู้เสื้อผ้า", en: "Wardrobe" },
      { id: "tueakasan",   thai: "ตู้เอกสาร",   en: "Filing cabinet" },
      { id: "tunirapai",   thai: "ตู้นิรภัย",   en: "Safe, vault" },
      { id: "tupraisanee", thai: "ตู้ไปรษณีย์", en: "Mailbox" },
    ],
    stats: { meaningCorrect: 55, altReviewCorrect: 40 },
  },
  tuyen: {
    id: "tuyen",
    thai: "ตู้เย็น",
    en: "fridge, refrigerator",
    roman: "dtûu-yen",
    pct: 0,
    definition: "fridge",
    clusterTags: [
      { cluster: "general", label: "General" },
    ],
    typeTags: ["Noun", "Common Use"],
    thaiAlt: [{ thai: "ตู้แช่" }],
    engAlt: "refrigerator, icebox",
    userSyns: ["cooler"],
    explanation: "Built from ตู้ (cabinet) + เย็น (cold) — literally a “cold cabinet”, and the everyday word for the kitchen appliance that keeps food cool.",
    finalConsonant: "น",
    examples: [
      { thai: "ฉันหาไอศกรีมในตู้เย็นไม่เจอ", en: "I couldn't find the ice cream in the fridge" },
      { thai: "ตู้เย็นเสียตั้งแต่เมื่อวาน",   en: "The fridge has been broken since yesterday" },
      { thai: "ช่วยปิดตู้เย็นด้วย",           en: "Please close the fridge" },
    ],
    compositions: [],
    stats: { meaningCorrect: 0, altReviewCorrect: 0 },
  },
  khiao: {
    id: "khiao",
    thai: "เขียว",
    en: "green",
    roman: "khǐao",
    pct: 40,
    definition: "green",
    clusterTags: [
      { cluster: "general", label: "General" },
    ],
    typeTags: ["Adjective", "Common Use"],
    thaiAlt: [{ thai: "สีเขียว" }],
    engAlt: "green-colored",
    userSyns: [],
    explanation: "The color green — of leaves, unripe fruit, or a traffic light. Usually paired with สี (color) as “สีเขียว” when naming the color itself.",
    finalConsonant: "ว",
    examples: [
      { thai: "ใบไม้สีเขียว",           en: "The leaves are green" },
      { thai: "ไฟเขียวแล้ว ไปได้เลย",   en: "The light is green — you can go" },
      { thai: "เต่าตัวนี้สีเขียวเข้ม",   en: "This turtle is dark green" },
    ],
    compositions: [],
    stats: { meaningCorrect: 48, altReviewCorrect: 35 },
  },
};

export default function DictionaryPage({ entryId, onBack, onBackToDashboard, onOpenWord = (t) => console.log(`→ dictionary: ${t}`) }) {
  const { user } = useAuth();
  const { pushUndo } = useUndo();
  // Internal navigation stack — clicking a word-composition tile pushes the current
  // id and switches to the tapped word's own entry; Back pops the stack, and only
  // calls the parent's onBack once there's nowhere left to go internally.
  const [currentId, setCurrentId] = useState(entryId);
  const [history, setHistory] = useState([]);
  const word = DICTIONARY[currentId];

  // Only the forward tile-click gets an undo entry — goBack already has its own
  // fallthrough-to-parent behavior, and undoing "went to word X" must always land
  // back on the previous word here, never exit the page.
  const goToWord = (id) => {
    const prevId = currentId;
    const prevHistory = history;
    pushUndo({
      label: `Back to “${DICTIONARY[prevId]?.thai ?? prevId}”`,
      undo: () => {
        setCurrentId(prevId);
        setHistory(prevHistory);
      },
    });
    setHistory((h) => [...h, currentId]);
    setCurrentId(id);
  };
  const goBack = () => {
    if (history.length === 0) {
      onBack();
      return;
    }
    setCurrentId(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  if (!word) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white dark:bg-[#0A1424]" style={quicksand}>
        <p className="text-[#7A8696] dark:text-[#8AA6C4]">No dictionary entry for “{currentId}”.</p>
        <button onClick={goBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>Back</button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-white dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      {/* ── top bar ── */}
      <header className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={goBack}
            className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
            style={nunito}
          >
            <span aria-hidden="true" className="text-[20px] leading-none">‹</span> Back
          </button>
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer text-[14px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
              style={quicksand}
            >
              <HomeIcon className="w-4 h-4" />
              Dashboard
            </button>
          )}
        </div>
        {/* hidden below sm — with two buttons on the left (Back + Dashboard), there's
            not enough room for this to sit on one line without wrapping into the
            button row */}
        <h1 className="hidden sm:block m-0 text-[19px] text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>
          Vocabulary <span className="font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>Dictionary</span>
        </h1>
        <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E2E8F0] dark:border-[#243A56] bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[17px] font-black shrink-0" style={nunito}>
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1360px] px-6 lg:px-10 pt-8 lg:pt-14 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          <MeaningColumn key={word.id} word={word} onOpenWord={onOpenWord} onOpenComposition={goToWord} />
          <ClauseColumn word={word} />
        </div>

        {/* ── progress bars — span the full width beneath both sections. Stay stacked
             until `lg` so labels like "Correct Usage for Alternative Review" have
             room to breathe instead of being squeezed into a half-width column. ── */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StatBar
            icon="🧠"
            label="Meaning Correct"
            pct={word.stats.meaningCorrect}
            from="#8FD46A"
            to="#4E9A46"
            delay={0}
          />
          <StatBar
            icon="✍️"
            label="Correct Usage for Alternative Review"
            pct={word.stats.altReviewCorrect}
            from="#7EC8E3"
            to="#3E7EC9"
            delay={0.15}
          />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── progress bars ─────────────────────────── */
function StatBar({ icon, label, pct, from, to, delay = 0 }) {
  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-[#F7F9FA] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-6 py-6 sm:px-7"
      style={{ animation: "mmm-rise 0.5s ease both", animationDelay: `${delay}s` }}
    >
      {/* soft ambient glow behind the badge, tinted to the bar's own gradient */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -left-8 w-28 h-28 rounded-full blur-2xl opacity-30"
        style={{ background: to }}
      />

      <div className="relative flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="flex items-center justify-center w-11 h-11 shrink-0 rounded-2xl text-[20px] shadow-sm"
            style={{ backgroundImage: `linear-gradient(160deg, ${from}, ${to})` }}
          >
            {icon}
          </span>
          <span className="text-[17px] sm:text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC] leading-tight" style={nunito}>
            {label}
          </span>
        </div>
        <span className="shrink-0 text-[28px] font-black leading-none" style={{ ...nunito, color: to }}>
          {pct}<span className="text-[16px] font-extrabold">%</span>
        </span>
      </div>

      <div className="relative h-4 rounded-full bg-[#E2E8ED] dark:bg-white/10 overflow-hidden">
        <div
          className="relative h-full rounded-full transition-[width] duration-[900ms] ease-out"
          style={{ width: `${pct}%`, backgroundImage: `linear-gradient(to right, ${from}, ${to})` }}
        />
        {/* glowing knob marking the current position on the track */}
        <span
          className="absolute top-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(0,0,0,0.06)] -translate-y-1/2 transition-[left] duration-[900ms] ease-out"
          style={{ left: `calc(${pct}% - 7px)`, boxShadow: `0 0 10px 2px ${to}66` }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

/* ─────────────────────────── left column: Meaning ─────────────────────────── */
function MeaningColumn({ word, onOpenWord, onOpenComposition }) {
  const [userSyns, setUserSyns] = useState(word.userSyns);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const addSyn = (e) => {
    e.preventDefault();
    const v = draft.trim();
    if (v) setUserSyns((s) => [...s, v]);
    setDraft("");
    setAdding(false);
  };

  return (
    <section>
      {/* word header: pill + english + pronunciation + mastery */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-8">
        <span className="rounded-2xl bg-[#4FB06A] px-6 py-3 text-[34px] font-black text-white leading-none shadow-[0_3px_10px_rgba(79,176,106,0.4)]" style={nunito}>
          {word.thai}
        </span>
        <span className="text-[32px] font-medium text-[#8A94A0] dark:text-[#8AA6C4] leading-none" style={quicksand}>
          {word.en}
        </span>
        <button
          aria-label="Play pronunciation"
          title="Play pronunciation"
          className="flex items-center justify-center w-11 h-11 rounded-full bg-[#F0F3F6] dark:bg-white/10 text-[#5A6A70] dark:text-[#A8BCA0] border-none cursor-pointer hover:bg-[#E2E8F0] transition-colors shrink-0"
        >
          <SpeakerIcon className="w-6 h-6" />
        </button>
        <span className="sm:ml-auto">
          <MasteryBadge pct={word.pct} />
        </span>
      </div>

      <h2 className="m-0 pb-2.5 text-[30px] font-black text-[#1A202C] dark:text-[#F0F6FC] border-b-2 border-[#EDEFF2] dark:border-[#1E3050]" style={nunito}>
        Meaning
      </h2>

      <div className="mt-6 flex flex-col gap-6">
        <Row label="Definition">
          <span className="text-[20px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.definition}</span>
        </Row>

        {/* category tags — cluster-coloured first, then grey grammatical tags */}
        <div className="flex flex-wrap gap-3">
          {word.clusterTags.map((t) => (
            <span
              key={t.label}
              className="rounded-full px-4.5 py-2 text-[15px] font-bold text-white shadow-sm"
              style={{ ...quicksand, background: CLUSTER_COLORS[t.cluster] || "#8A94A8" }}
            >
              {t.label}
            </span>
          ))}
          {word.typeTags.map((t) => (
            <span key={t} className="rounded-full bg-[#8A94A8] dark:bg-white/10 px-4.5 py-2 text-[15px] font-bold text-white dark:text-[#D6E2F0]" style={quicksand}>
              {t}
            </span>
          ))}
        </div>

        <Row label="Thai Alternative">
          <span className="flex flex-wrap gap-x-2 gap-y-1 items-baseline">
            {word.thaiAlt.map((a) => (
              <button
                key={a.thai}
                onClick={() => onOpenWord(a.thai)}
                title={`Open “${a.thai}” in a dictionary`}
                className="bg-transparent border-none cursor-pointer p-0 text-[19px] font-bold text-[#3E7A2E] dark:text-[#A8E06C] underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid"
                style={quicksand}
              >
                {a.thai}
              </button>
            ))}
            <span className="text-[14px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              (tap to open in a dictionary)
            </span>
          </span>
        </Row>

        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3">
          <Row label="Alternative">
            <span className="text-[17px] text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.engAlt}</span>
          </Row>
          <Row label="User Synonyms">
            <div className="flex flex-wrap items-center gap-2.5">
              {userSyns.map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-[#EDEFF2] dark:bg-white/10 pl-3.5 pr-2 py-1.5 text-[15px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>
                  {s}
                  <button
                    onClick={() => setUserSyns((arr) => arr.filter((x) => x !== s))}
                    aria-label={`Remove ${s}`}
                    className="flex items-center justify-center w-4.5 h-4.5 rounded-full bg-black/10 dark:bg-white/20 text-[#5A6A70] dark:text-[#C4D2E0] border-none cursor-pointer hover:bg-[#D9534F] hover:text-white transition-colors text-[12px] leading-none"
                  >
                    ×
                  </button>
                </span>
              ))}
              {adding ? (
                <form onSubmit={addSyn} className="inline-flex">
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={addSyn}
                    placeholder="synonym…"
                    className="w-28 rounded-full bg-white dark:bg-[#0F1E35] border border-[#B9D98A] dark:border-[#3A5A2A] outline-none px-3.5 py-1.5 text-[15px] text-[#2D3748] dark:text-[#E8F0F8]"
                    style={quicksand}
                  />
                </form>
              ) : (
                <button
                  onClick={() => setAdding(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#4A5568] dark:bg-[#243A56] px-3.5 py-1.5 text-[14px] font-bold text-white border-none cursor-pointer hover:bg-[#2D3748] transition-colors"
                  style={quicksand}
                >
                  + Synonyms
                </button>
              )}
            </div>
          </Row>
        </div>

        <div>
          <h3 className="m-0 mb-2 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Explanation</h3>
          <p className="m-0 text-[17px] leading-relaxed text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.explanation}</p>
        </div>

        {word.examples?.length > 0 && (
          <div>
            <h3 className="m-0 mb-3 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Example Sentences</h3>
            <div className="flex flex-col gap-3">
              {word.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#F0F3F6] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-3.5"
                >
                  <p className="m-0 text-[17px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{ex.thai}</p>
                  <p className="m-0 mt-1 text-[15px] italic text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>{ex.en}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {word.compositions?.length > 0 && (
          <div>
            <div className="flex items-baseline gap-2.5 mb-3">
              <h3 className="m-0 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Word Compositions</h3>
              <span className="text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>(refreshes daily)</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {word.compositions.map((c, i) => {
                // Only compositions with their own dictionary entry can be opened.
                const valid = !!DICTIONARY[c.id];
                const tint = COMPOSITION_TINTS[i % COMPOSITION_TINTS.length];
                return (
                  <button
                    key={c.id}
                    onClick={() => valid && onOpenComposition(c.id)}
                    disabled={!valid}
                    title={valid ? `Open “${c.thai}” in the dictionary` : `No dictionary entry for “${c.thai}” yet`}
                    style={valid ? { "--tint-bg": tint.bg, "--tint-dark": tint.dark } : undefined}
                    className={`flex flex-col items-center gap-1 rounded-2xl border px-5 py-3.5 transition-all duration-200 ${
                      valid
                        ? "bg-[var(--tint-bg)] dark:bg-[var(--tint-dark)] border-black/5 dark:border-white/10 cursor-pointer hover:-translate-y-1 hover:shadow-[0_8px_20px_rgba(0,0,0,0.1)]"
                        : "bg-[#F0F3F6] dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <span className="text-[20px] font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>{c.thai}</span>
                    <span className="text-[13px] font-bold text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>{c.en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
      <span className="text-[17px] font-black italic text-[#1A202C] dark:text-[#F0F6FC] shrink-0" style={nunito}>{label}</span>
      {children}
    </div>
  );
}

/* ─────────────────────────── right column: Clause ─────────────────────────── */
function ClauseColumn({ word }) {
  const matchId = CLAUSES.find((c) => word.finalConsonant && c.letters.includes(word.finalConsonant))?.id;

  return (
    <section>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-2.5 border-b-2 border-[#EDEFF2] dark:border-[#1E3050]">
        <h2 className="m-0 text-[30px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Clause</h2>
        <span className="flex items-center gap-5">
          <LegendDot color="#9CCB6B" label="Alive" />
          <LegendDot color="#F0A860" label="Dead" />
        </span>
      </div>

      {!word.finalConsonant && (
        <p className="mt-4 text-[15px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
          Open syllable — this word has no final consonant, so it isn’t in any class.
        </p>
      )}

      <div className="mt-6 flex flex-col gap-5">
        {CLAUSES.map((c) => (
          <ClauseRow key={c.id} clause={c} matched={c.id === matchId} finalConsonant={word.finalConsonant} />
        ))}
      </div>
    </section>
  );
}

function ClauseRow({ clause, matched, finalConsonant }) {
  const tint = clause.alive
    ? { bg: "bg-[#9CCB6B]/[0.07] dark:bg-[#9CCB6B]/[0.06]", border: "border-[#9CCB6B]/25 dark:border-[#9CCB6B]/20" }
    : { bg: "bg-[#F0A860]/[0.07] dark:bg-[#F0A860]/[0.06]", border: "border-[#F0A860]/25 dark:border-[#F0A860]/20" };

  return (
    <div
      className={`
        group relative flex items-start gap-5 rounded-2xl px-4 py-3.5 border transition-all duration-200
        ${matched
          ? "bg-[#EBF7DC] dark:bg-[#16260E] border-[#9CCB6B] dark:border-[#3A6A2A] shadow-[0_6px_20px_rgba(156,203,107,0.3)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.3)]"
          : `${tint.bg} ${tint.border} hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]`}
      `}
    >
      {matched && (
        <span
          className="absolute -top-3 right-5 rounded-full bg-gradient-to-r from-[#8FD46A] to-[#4E9A46] px-3 py-1 text-[11px] font-black tracking-wide text-white shadow-[0_2px_8px_rgba(78,154,70,0.5)]"
          style={nunito}
        >
          ✓ MATCH
        </span>
      )}
      <span
        className="flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl text-white text-[14px] font-black shadow-sm ring-2 ring-white dark:ring-[#0A1424]"
        style={{ ...nunito, backgroundImage: clause.alive ? "linear-gradient(160deg,#B6E08A,#7FAE55)" : "linear-gradient(160deg,#F5C68A,#D98A45)" }}
      >
        {clause.label}
      </span>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 pt-2">
        <span className="text-[17px] text-[#3A4658] dark:text-[#C4D2E0]" style={quicksand}>Consonant letters</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {clause.letters.map((l, i) => {
            const hit = matched && l === finalConsonant;
            return (
              <span
                key={`${l}-${i}`}
                className={`text-[27px] leading-none ${hit ? "rounded-lg bg-[#B6E08A] dark:bg-[#3A6A2A] px-2.5 py-1 font-black text-[#2E6A22] dark:text-[#CFF0A8] shadow-sm" : "text-[#2D3748] dark:text-[#E8F0F8]"}`}
                style={nunito}
              >
                {l}
              </span>
            );
          })}
        </span>
      </div>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="w-4.5 h-4.5 rounded-full" style={{ background: color }} aria-hidden="true" />
      <span className="text-[16px] font-extrabold" style={{ ...nunito, color }}>{label}</span>
    </span>
  );
}

/* ─────────────────────────── mastery badge ─────────────────────────── */
function MasteryBadge({ pct }) {
  const tier = TIERS[tierForPct(pct)];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 shadow-sm"
      style={{ backgroundImage: `linear-gradient(to right, ${tier.from}, ${tier.to})` }}
    >
      {tier.icon === "sunset" ? (
        <SunsetIcon className="w-7 h-6" />
      ) : (
        <span className="text-[16px]" aria-hidden="true">{tier.icon}</span>
      )}
      <span className="text-[16px] font-black italic" style={{ ...nunito, color: tier.textColor }}>{tier.label}</span>
    </span>
  );
}

/* ─────────────────────────── icons ─────────────────────────── */
function HomeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 11.5 12 4l8 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10v9h12v-9" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 19v-5h4v5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function SpeakerIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Exported so other pages (e.g. ClusterWordsPage's mastery icons) can reuse the same
// sunset mark. The gradient id is unique per instance via useId — this icon is meant
// to be rendered many times on one page (once per sunsetted word), and a hardcoded id
// would mean every instance after the first silently references the first one's <defs>.
export function SunsetIcon({ className }) {
  const gradId = `mmm-sunset-${useId()}`;
  return (
    <svg viewBox="0 0 28 22" className={className}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBE08A" />
          <stop offset="100%" stopColor="#F0913F" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="12" r="7.5" fill={`url(#${gradId})`} />
      <line x1="3"  y1="15" x2="25" y2="15" stroke="#D97B34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="6"  y1="18.5" x2="22" y2="18.5" stroke="#D97B34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="9"  y1="21.5" x2="19" y2="21.5" stroke="#D97B34" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
