import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// ── placeholder new-word queue (replace with API fetch) ──
// e.g. useEffect(() => { fetch("/api/lessons/next").then(r => r.json()).then(setWords) }, [])
// Each word is read through 3 subpages, in order: word+synonyms, translation+explanation, examples.
const WORDS = [
  {
    id: "mai",
    thai: "ไม่",
    roman: "mâi",
    synonyms: ["ไม่ใช่", "เปล่า"],
    en: "No, Refusal",
    explanation: "Used right before a verb or adjective to negate it — the single most common way to say “no” or “not” in Thai.",
    examples: [
      { thai: "ฉันไม่ชอบกาแฟ", en: "I don't like coffee" },
      { thai: "เขาไม่มาวันนี้", en: "He isn't coming today" },
      { thai: "ไม่เป็นไร", en: "It's okay / Never mind" },
    ],
  },
  {
    id: "muu",
    thai: "หมู",
    roman: "mǔu",
    synonyms: ["สุกร"],
    en: "Pig, Pork",
    explanation: "Refers to the animal or its meat — “หมูทอด” is fried pork, one of the most common dishes on a Thai menu.",
    examples: [
      { thai: "ฉันสั่งข้าวหมูทอด", en: "I ordered fried pork with rice" },
      { thai: "หมูตัวนี้อ้วนมาก", en: "This pig is very fat" },
      { thai: "แกงหมูอร่อยไหม", en: "Is the pork curry good?" },
    ],
  },
];

const SLIDES_PER_WORD = 3;
const TOTAL_STEPS = WORDS.length * SLIDES_PER_WORD;

export default function VocabularyReadingSession({ onBack, onFinish = (ids) => console.log("→ transfer to daily reviews:", ids) }) {
  const { user } = useAuth();
  const [step, setStep] = useState(0);

  const wordIndex = Math.floor(step / SLIDES_PER_WORD);
  const slideIndex = step % SLIDES_PER_WORD;
  const word = WORDS[wordIndex];
  const isFirst = step === 0;
  const isLastStep = step === TOTAL_STEPS - 1;

  const goPrev = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);
  const goNext = useCallback(() => {
    setStep((s) => {
      if (s === TOTAL_STEPS - 1) {
        onFinish(WORDS.map((w) => w.id));
        onBack();
        return s;
      }
      return s + 1;
    });
  }, [onFinish, onBack]);

  // ‹/› arrow keys mirror the on-screen chevrons — skipped whenever a text field has
  // focus, same guard as the global Cmd+Z listener in UndoContext.jsx (not currently
  // reachable here since this page has no inputs, but matches the app-wide convention).
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-white dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      {/* ── top bar ── */}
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
          Vocabulary <span className="font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>Reading</span>
        </h1>

        <div
          className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E2E8F0] dark:border-[#243A56] bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[17px] font-black shrink-0"
          style={nunito}
        >
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
      </header>

      {/* ── word progress + subpage dots ── */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pb-5">
        <span className="text-[12px] font-black uppercase tracking-[0.14em] text-[#8A94A0] dark:text-[#7A8CA0]" style={nunito}>
          New word {wordIndex + 1} of {WORDS.length}
        </span>
        <div className="flex items-center gap-2">
          {Array.from({ length: SLIDES_PER_WORD }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === slideIndex ? "w-6 bg-[#4E9A46] dark:bg-[#7BC74D]" : "w-1.5 bg-[#E2E8ED] dark:bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>

      {/* ── full-bleed reading band ── */}
      <div
        key={step}
        className="relative flex items-center justify-between gap-4 bg-[#CBD3DA] dark:bg-[#111F2C] transition-colors duration-300 px-4 sm:px-10 lg:px-20 min-h-[70vh] py-16"
        style={{ animation: "mmm-rise 0.35s ease both" }}
      >
        {!isFirst ? (
          <ChevronButton direction="prev" onClick={goPrev} ariaLabel="Previous" />
        ) : (
          <span className="w-11 sm:w-14 shrink-0" aria-hidden="true" />
        )}

        <div className="flex-1 flex items-center justify-center min-w-0">
          {slideIndex === 0 && <WordSlide word={word} />}
          {slideIndex === 1 && <TranslationSlide word={word} />}
          {slideIndex === 2 && <ExamplesSlide word={word} />}
        </div>

        {isLastStep ? (
          <button
            onClick={goNext}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 sm:px-8 py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
            style={nunito}
          >
            Finish <span aria-hidden="true">→</span>
          </button>
        ) : (
          <ChevronButton direction="next" onClick={goNext} ariaLabel="Next" />
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── subpage 1: word + synonyms ─────────────────────────── */
function WordSlide({ word }) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex items-center gap-4">
        <span className="text-[clamp(52px,9vw,84px)] font-black leading-none text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
          {word.thai}
        </span>
        <button
          aria-label="Play pronunciation"
          title="Play pronunciation"
          className="flex items-center justify-center w-11 h-11 rounded-full bg-white/70 dark:bg-white/10 text-[#2D5A3A] dark:text-[#A8E06C] border-none cursor-pointer hover:bg-white transition-colors shrink-0"
        >
          <SpeakerIcon className="w-6 h-6" />
        </button>
      </div>

      {word.synonyms.length > 0 && (
        <div className="flex flex-col items-center gap-2.5">
          <span className="text-[14px] italic text-[#5A6A78] dark:text-[#8AA6C4]" style={quicksand}>
            (other thai synonyms)
          </span>
          <div className="flex flex-wrap justify-center gap-2.5">
            {word.synonyms.map((s) => (
              <span
                key={s}
                className="rounded-full bg-white/70 dark:bg-white/10 px-4 py-1.5 text-[17px] font-bold text-[#2D3748] dark:text-[#E8F0F8]"
                style={quicksand}
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── subpage 2: translation + explanation ─────────────────────────── */
function TranslationSlide({ word }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center max-w-[720px] px-4">
      <span className="text-[clamp(36px,6vw,52px)] font-black leading-tight text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
        {word.en}
      </span>
      <p className="m-0 text-[17px] sm:text-[18px] italic leading-relaxed text-[#3A4A58] dark:text-[#B9CCD8]" style={quicksand}>
        {word.explanation}
      </p>
    </div>
  );
}

/* ─────────────────────────── subpage 3: example sentences ─────────────────────────── */
function ExamplesSlide({ word }) {
  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[560px] px-4">
      <span className="text-[13px] font-black uppercase tracking-[0.14em] text-[#5A6A78] dark:text-[#8AA6C4]" style={nunito}>
        Example Sentences
      </span>
      <div className="flex flex-col gap-3 w-full">
        {word.examples.map((ex, i) => (
          <div
            key={i}
            className="rounded-2xl bg-white/70 dark:bg-white/5 border border-white/40 dark:border-white/10 px-5 py-3.5 text-center"
            style={{ animation: "mmm-rise 0.4s ease both", animationDelay: `${i * 0.08}s` }}
          >
            <p className="m-0 text-[17px] font-bold text-[#1B2A3A] dark:text-[#E8F0F8]" style={quicksand}>{ex.thai}</p>
            <p className="m-0 mt-1 text-[14.5px] italic text-[#5A6A78] dark:text-[#8AA6C4]" style={quicksand}>{ex.en}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────── chevron nav ─────────────────────────── */
function ChevronButton({ direction, onClick, ariaLabel }) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      className="flex items-center justify-center shrink-0 w-11 sm:w-14 h-11 sm:h-14 rounded-full bg-transparent border-none cursor-pointer text-[#3A4A58] dark:text-[#8AA6C4] hover:text-[#1B2A3A] dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/10 transition-all duration-200"
    >
      <svg viewBox="0 0 24 24" className="w-8 h-8 sm:w-9 sm:h-9" fill="none">
        {direction === "prev" ? (
          <path d="M15 5 7 12l8 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M9 5l8 7-8 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </button>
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
