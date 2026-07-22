import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// The five Thai tones. `label`/`thai` are only used in the post-check reveal (never
// shown on the options themselves — those are speaker-only, see `options` below, so
// the tone must be identified by ear). Only three options show per question (the
// correct one + two distractors) — see `options` in the component.
const TONES = [
  { id: "mid",     label: "Mid",     thai: "สามัญ" },
  { id: "low",     label: "Low",     thai: "เอก" },
  { id: "falling", label: "Falling", thai: "โท" },
  { id: "high",    label: "High",    thai: "ตรี" },
  { id: "rising",  label: "Rising",  thai: "จัตวา" },
];
const TONE_BY_ID = Object.fromEntries(TONES.map((t) => [t.id, t]));

// Fisher–Yates — used to shuffle the tone choices so the correct one isn't always first.
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Forgiving meaning check — accepts any listed synonym, tolerant of plurals, a
// leading "the/a", or extra words around the core term ("the forest" → forest).
function meaningMatches(word, typed) {
  const nu = typed.trim().toLowerCase().replace(/^(the|a|an)\s+/, "");
  if (!nu) return false;
  return word.accept.some((a) => {
    const na = a.toLowerCase();
    return nu === na || nu.includes(na);
  });
}

/**
 * Batch review — fires after every batch of read words (see VocabularyReadingSession).
 * words: the batch just read, each { id, thai, roman, en, tone, accept: [string] }.
 * onDone advances to the next reading batch (or finishes); onBack returns home.
 */
export default function BatchReview({ words, onDone, onBack }) {
  const { user } = useAuth();
  const [subPhase, setSubPhase] = useState("intro"); // "intro" | "quiz" | "summary"
  const [idx, setIdx] = useState(0);
  const [meaning, setMeaning] = useState("");
  const [tone, setTone] = useState(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState([]);

  const word = words[idx];
  const isLast = idx === words.length - 1;
  // Three tone choices per word: the correct tone plus two distractors, shuffled once
  // per word (keyed on the word object) so the buttons stay put across re-renders.
  const options = useMemo(() => {
    const distractors = shuffle(TONES.filter((t) => t.id !== word.tone)).slice(0, 2);
    return shuffle([TONE_BY_ID[word.tone], ...distractors]);
  }, [word]);
  const canCheck = meaning.trim().length > 0 && tone != null;

  // placeholder — plays that tone's pronunciation once the backend serves audio
  const playTone = () => {};

  const check = useCallback(() => { if (canCheck) setChecked(true); }, [canCheck]);
  const next = useCallback(() => {
    setResults((r) => [
      ...r,
      {
        id: word.id, thai: word.thai, en: word.en, tone: word.tone,
        toneOk: tone === word.tone,
        meaningOk: meaningMatches(word, meaning),
      },
    ]);
    if (isLast) { setSubPhase("summary"); return; }
    setIdx((i) => i + 1);
    setMeaning("");
    setTone(null);
    setChecked(false);
  }, [word, tone, meaning, isLast]);

  // Keyboard-only path: digits 1–3 pick a tone option (matching the numbers shown on
  // each box) and Enter checks the answer, then advances — works regardless of what's
  // focused, so a mouse is never required. Re-subscribes every render (via check/next,
  // which are recreated each render) so the handler always closes over current state.
  useEffect(() => {
    if (subPhase !== "quiz") return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!checked && /^[1-9]$/.test(e.key)) {
        const n = Number(e.key);
        if (n >= 1 && n <= options.length) {
          e.preventDefault();
          const t = options[n - 1];
          playTone(t);
          setTone(t.id);
        }
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        checked ? next() : check();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [subPhase, checked, options, check, next]);

  /* ─────────────────────────── intro banner ─────────────────────────── */
  if (subPhase === "intro") {
    return (
      <Shell onBack={onBack} user={user}>
        <div className="flex-1 flex items-center justify-center px-6 py-14">
          <div className="max-w-[520px] text-center" style={{ animation: "mmm-pop 0.5s cubic-bezier(.34,1.56,.64,1) both" }}>
            <div
              className="mx-auto mb-6 flex items-center justify-center w-20 h-20 rounded-3xl bg-linear-to-br from-[#7BC74D] to-[#A8E06C] text-[40px] shadow-[0_10px_28px_rgba(123,199,77,0.4)]"
              style={{ animation: "float-soft 4s ease-in-out infinite" }}
              aria-hidden="true"
            >
              🎉
            </div>
            <h2 className="m-0 text-[clamp(26px,4vw,34px)] font-black text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
              Batch complete!
            </h2>
            <p className="m-0 mt-3 text-[16px] leading-relaxed text-[#5A6A78] dark:text-[#9FB6C0]" style={quicksand}>
              You just read <b>{words.length} new words</b>. Let&rsquo;s lock them in — pick each tone and type its meaning.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {words.map((w) => (
                <span
                  key={w.id}
                  className="rounded-full bg-[#F1F8E2] dark:bg-[#16260E] border border-[#CDE8B0] dark:border-[#2C4A1A] px-4 py-1.5 text-[17px] font-bold text-[#3E7A2E] dark:text-[#A8E06C]"
                  style={quicksand}
                >
                  {w.thai}
                </span>
              ))}
            </div>
            <button
              onClick={() => setSubPhase("quiz")}
              className="mt-9 inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              Start review <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ─────────────────────────── summary ─────────────────────────── */
  if (subPhase === "summary") {
    const fullCorrect = results.filter((r) => r.toneOk && r.meaningOk).length;
    const verdict =
      fullCorrect === words.length ? { icon: "🏆", title: "Perfect batch!" }
      : fullCorrect >= words.length / 2 ? { icon: "🎉", title: "Nicely done!" }
      : { icon: "🌱", title: "Keep at it!" };
    return (
      <Shell onBack={onBack} user={user}>
        <div className="mx-auto w-full max-w-[640px] px-5 pt-2 pb-16">
          <div
            className="flex items-center gap-5 rounded-[28px] bg-linear-to-r from-[#E4F3DC] to-[#DCEFF6] dark:from-[#15251A] dark:to-[#10222E] px-7 py-6"
            style={{ animation: "mmm-rise 0.5s ease both" }}
          >
            <span
              className="flex items-center justify-center w-14 h-14 shrink-0 rounded-2xl bg-white dark:bg-white/10 text-[28px] shadow-sm"
              style={{ animation: "mmm-pop 0.5s 0.15s cubic-bezier(.34,1.56,.64,1) both" }}
              aria-hidden="true"
            >
              {verdict.icon}
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[clamp(20px,2.6vw,26px)] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                {verdict.title}
              </h2>
              <p className="m-0 mt-1 text-[15px] text-[#4A5A64] dark:text-[#A9C4CE]" style={quicksand}>
                You nailed <b>{fullCorrect}</b> of {words.length} words — tone and meaning both.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            {results.map((r, i) => (
              <div
                key={r.id}
                className="flex items-center gap-3 rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-3.5"
                style={{ animation: `mmm-rise 0.4s ${i * 0.06}s ease both` }}
              >
                <span className="text-[24px] font-black text-[#1B2A3A] dark:text-[#EAF2FC] shrink-0" style={nunito}>{r.thai}</span>
                <span className="text-[15px] text-[#5A6A70] dark:text-[#9FB6C0] truncate" style={quicksand}>{r.en}</span>
                <div className="ml-auto flex items-center gap-2 shrink-0">
                  <Mark ok={r.toneOk} label="Tone" />
                  <Mark ok={r.meaningOk} label="Meaning" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-9 flex justify-center">
            <button
              onClick={onDone}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              Continue <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ─────────────────────────── quiz ─────────────────────────── */
  const toneOk = tone === word.tone;
  return (
    <Shell onBack={onBack} user={user}>
      {/* progress */}
      <div className="flex flex-col items-center gap-2.5 pb-4">
        <span className="text-[12px] font-black uppercase tracking-[0.14em] text-[#8A94A0] dark:text-[#7A8CA0]" style={nunito}>
          Review · word {idx + 1} of {words.length}
        </span>
        <div className="flex items-center gap-2">
          {words.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === idx ? "w-6 bg-[#4E9A46] dark:bg-[#7BC74D]"
                : i < idx ? "w-1.5 bg-[#7BC74D]/60"
                : "w-1.5 bg-[#E2E8ED] dark:bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>

      <div key={idx} className="mx-auto w-full max-w-[640px] px-5 pb-16" style={{ animation: "mmm-rise 0.4s ease both" }}>
        {/* word */}
        <div className="flex flex-col items-center justify-center rounded-[28px] bg-[#F1F8E2] dark:bg-[#12240C] border border-[#DCEFC4] dark:border-[#24401A] px-6 py-12">
          <span className="text-[clamp(48px,9vw,68px)] font-black leading-none text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
            {word.thai}
          </span>
        </div>

        {/* tone */}
        <div className="mt-8 mb-3 flex items-baseline gap-2">
          <h3 className="m-0 text-[17px] font-black text-[#1B2A3A] dark:text-[#F0F6FC]" style={nunito}>
            Which tone is this?
          </h3>
          <span className="text-[12px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
            tap, or press 1–{options.length}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {options.map((t, i) => {
            const selected = tone === t.id;
            const isRight = checked && t.id === word.tone;
            const isWrongPick = checked && selected && t.id !== word.tone;
            let cls;
            if (isRight) cls = "bg-[#EAF6E1] dark:bg-[#16260E] border-[#7BC74D] text-[#3E7A2E] dark:text-[#A8E06C]";
            else if (isWrongPick) cls = "bg-[#FDECEC] dark:bg-[#2E1416] border-[#F06A6A] text-[#C23B3B] dark:text-[#F0A0A0]";
            else if (selected) cls = "bg-[#F1F8E2] dark:bg-[#16260E] border-[#7BC74D] text-[#3E7A2E] dark:text-[#A8E06C]";
            else cls = "bg-white dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] text-[#5A6A70] dark:text-[#9FB6C0] hover:border-[#B7DE92] dark:hover:border-[#3C5A2A]";
            return (
              <button
                key={t.id}
                onClick={() => { if (!checked) { playTone(t); setTone(t.id); } }}
                disabled={checked}
                aria-pressed={selected}
                aria-label={`${i + 1}: ${t.label} tone`}
                className={`relative flex items-center justify-center rounded-2xl border-2 px-1 py-6 cursor-pointer transition-colors duration-150 disabled:cursor-default ${cls}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute top-2 left-2.5 text-[13px] font-black leading-none opacity-70"
                  style={nunito}
                >
                  {i + 1}
                </span>
                <SpeakerIcon className="w-6 h-6" />
              </button>
            );
          })}
        </div>
        {checked && !toneOk && (
          <p className="mt-2.5 text-[13px] font-bold text-[#C23B3B] dark:text-[#F0A0A0]" style={quicksand}>
            Correct tone: {TONE_BY_ID[word.tone].label} ({TONE_BY_ID[word.tone].thai})
          </p>
        )}

        {/* meaning */}
        <h3 className="mt-7 mb-3 text-[17px] font-black text-[#1B2A3A] dark:text-[#F0F6FC]" style={nunito}>
          What does it mean?
        </h3>
        <input
          autoFocus
          value={meaning}
          readOnly={checked}
          onChange={(e) => setMeaning(e.target.value)}
          placeholder="Type the meaning in English…"
          className={`w-full rounded-2xl border-2 bg-[#F7F9FA] dark:bg-[#0F1E35] outline-none transition-colors px-5 py-3.5 text-[17px] text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#A5B0BC] dark:placeholder:text-[#5E7290] ${
            !checked ? "border-[#E2E8F0] dark:border-[#243A56] focus:border-[#7BC74D]"
            : meaningMatches(word, meaning) ? "border-[#7BC74D]"
            : "border-[#F06A6A]"
          }`}
          style={quicksand}
        />
        {!checked ? (
          <p className="mt-2.5 text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
            Press Enter to check your answer.
          </p>
        ) : (
          <>
            {meaningMatches(word, meaning) ? (
              <p className="mt-2.5 text-[13px] font-bold text-[#3E7A2E] dark:text-[#A8E06C]" style={quicksand}>
                Nice — that&rsquo;s “{word.en}”.
              </p>
            ) : (
              <p className="mt-2.5 text-[13px] font-bold text-[#C23B3B] dark:text-[#F0A0A0]" style={quicksand}>
                Accepted answers: {word.accept.join(", ")}
              </p>
            )}
            <p className="mt-1 text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              Press Enter for the next word.
            </p>
          </>
        )}

        {/* action */}
        <div className="mt-8 flex justify-center">
          {!checked ? (
            <button
              onClick={check}
              disabled={!canCheck}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#4E9A46] dark:bg-[#7BC74D] text-white dark:text-[#0A1424] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(78,154,70,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              style={nunito}
            >
              Check
            </button>
          ) : (
            <button
              onClick={next}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              {isLast ? "See results" : "Next"} <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* ─────────────────────────── shared shell ─────────────────────────── */
function Shell({ onBack, user, children }) {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-white dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      <header className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
          style={nunito}
        >
          <HomeIcon className="w-5 h-5" />
          Back
        </button>
        <h1 className="m-0 text-[19px] text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>
          Vocabulary <span className="font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>Review</span>
        </h1>
        <div
          className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E2E8F0] dark:border-[#243A56] bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[17px] font-black shrink-0"
          style={nunito}
        >
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
      </header>
      {children}
    </div>
  );
}

function Mark({ ok, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
        ok
          ? "bg-[#EAF6E1] dark:bg-[#16260E] text-[#3E7A2E] dark:text-[#A8E06C]"
          : "bg-[#FDECEC] dark:bg-[#2E1416] text-[#C23B3B] dark:text-[#F0A0A0]"
      }`}
      style={quicksand}
    >
      <span aria-hidden="true">{ok ? "✓" : "✗"}</span> {label}
    </span>
  );
}

/* ─────────────────────────── icons / glyphs ─────────────────────────── */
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
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

