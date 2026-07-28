import ContinueButton from "./ContinueButton.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Shared focus ring for keyboard navigation — every interactive element in this
// panel reuses this so tabbing through it looks and behaves consistently.
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BC74D] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#15251A]";

// pastel tint cycle for cluster icon badges — purely decorative, data-driven so any
// future category (not just School/General/Work) still gets a nicely tinted badge.
const TINTS = [
  { bg: "#FCEAD1", dark: "#3A2C14" },
  { bg: "#DCEAFB", dark: "#152A3A" },
  { bg: "#FBE0E8", dark: "#341A22" },
  { bg: "#E1F3E2", dark: "#16301A" },
  { bg: "#F1E3FA", dark: "#2A1A38" },
];

// Same three-tier accuracy language used on the Reviews side of the dashboard —
// reusing it here means a glance at any progress number in the app means the
// same thing, instead of green-always regardless of how far along you are.
function tier(pct) {
  if (pct >= 85) return { text: "#3E7A2E", darkText: "#A8E06C", bar: ["#4E9A46", "#7BC74D"] };
  if (pct >= 65) return { text: "#B5740F", darkText: "#F0C36B", bar: ["#D69A2E", "#F0B94A"] };
  return { text: "#B23D3D", darkText: "#F0A3A3", bar: ["#C2504F", "#E2726F"] };
}

/**
 * Left panel — Lessons.
 * data: { remaining, clusters: [{id, icon, name, pct}], upcomingWords: [{id, thai, en, dot}] }
 * Handlers navigate to future tabs (Word Clusters / Index) — placeholders for now.
 */
export default function LessonPanel({ data, onContinue, onSeeAllClusters, onOpenCluster, onOpenIndex, onOpenWord }) {
  return (
    <section data-tour="lessons" className="relative flex-1 min-w-0 flex flex-col rounded-[20px] overflow-hidden">

        {/* ── Header zone ─────────────────────────────────────── */}
        <div className="relative bg-[#EDF6E1] dark:bg-[#15251A] px-7 pt-6 pb-6 flex items-start gap-5 transition-colors duration-300 overflow-hidden">

          {/* decorative corner flourish + dotted texture */}
          <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-6 w-40 h-28 opacity-40 dark:opacity-20">
            <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#7BC74D" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.12]"
            style={{ backgroundImage: "radial-gradient(#ffffff 1.5px, transparent 1.5px)", backgroundSize: "16px 16px", maskImage: "linear-gradient(to bottom, black, transparent)" }}
          />

          {/* dog mascot on a splash blob */}
          <div className="relative hidden sm:flex shrink-0 w-28 h-28 items-center justify-center" aria-hidden="true">
            <div className="w-full h-full" style={{ animation: "float-soft 5s ease-in-out infinite" }}>
              <DogMascot />
            </div>
            <span
              className="absolute top-1 right-3 w-2.5 h-2.5 rounded-full bg-[#A8E06C]"
              style={{ animation: "sparkle 2.6s ease-in-out infinite" }}
            />
            <span
              className="absolute bottom-3 -left-1 w-2 h-2 rounded-full bg-[#7BC74D]"
              style={{ animation: "sparkle 3.2s ease-in-out infinite", animationDelay: "0.9s" }}
            />
          </div>

          <div className="relative flex-1 min-w-0">
            <p className="m-0 mb-1 text-[12px] font-bold uppercase tracking-[0.14em] text-[#5BA332] dark:text-[#8FD666]" style={quicksand}>
              บทเรียนของคุณ · Your queue
            </p>
            <div className="flex items-center gap-3">
              <h2 className="m-0 text-[28px] font-black text-[#1F2B1A] dark:text-[#EFF7E8]" style={nunito}>
                Today&rsquo;s Lessons
              </h2>
            </div>
            <p className="mt-2 mb-4 max-w-96 text-[15.5px] leading-relaxed text-[#4A5A44] dark:text-[#B9CCB0]" style={quicksand}>
              You still have {data.remaining} more lessons to go — lets keep pushing!
            </p>
            <div className="flex items-center gap-4">
              <ContinueButton onClick={onContinue} />
              {/* lessons-remaining badge, now legible on its own */}
              <div
                title="Lessons remaining today"
                className="flex flex-col items-center justify-center px-4 py-1.5 rounded-xl bg-white dark:bg-[#0F1E35] shadow-[0_2px_8px_rgba(0,0,0,0.1)]"
              >
                <span className="text-[19px] leading-tight font-black text-[#1F2B1A] dark:text-[#EFF7E8]" style={nunito}>
                  {data.remaining}
                </span>
                <span className="text-[9.5px] font-bold uppercase tracking-wide text-[#8AA07E] dark:text-[#7A9070] whitespace-nowrap" style={quicksand}>
                  left today
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Clusters towards Completion ─────────────────────── */}
        <div className="relative bg-[#DCEDC0] dark:bg-[#1B2D1E] px-7 py-6 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 80 80" className="pointer-events-none absolute -bottom-6 -left-6 w-24 h-24 opacity-30 dark:opacity-15">
            <circle cx="40" cy="40" r="38" fill="none" stroke="#4E9A46" strokeWidth="2" strokeDasharray="3 7" />
          </svg>
          <div className="flex items-center justify-between mb-2">
            <h3 className="m-0 text-[24px] font-extrabold text-[#243318] dark:text-[#E4F0D8]" style={nunito}>
              Clusters towards Completion
            </h3>
            <button
              onClick={onSeeAllClusters}
              className={`flex items-center gap-0.5 rounded-md bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#3A4A30] dark:text-[#C4D8B8] hover:text-[#5BA332] dark:hover:text-[#A8E06C] transition-colors ${FOCUS_RING}`}
              style={quicksand}
            >
              See All <span aria-hidden="true" className="text-[19px] leading-none">›</span>
            </button>
          </div>
          <div aria-hidden="true" className="h-2 w-48 rounded-full bg-white/70 dark:bg-white/10 mb-4" />

          <div className="flex flex-col">
            {data.clusters.map((cl, i) => {
              const tint = TINTS[i % TINTS.length];
              const t = tier(cl.pct);
              const done = cl.pct >= 100;
              return (
                <div
                  key={cl.id}
                  className={`group grid grid-cols-[auto_92px_1fr_auto_auto] items-center gap-4 rounded-2xl px-3 py-3 transition-colors duration-200 hover:bg-white/45 dark:hover:bg-white/5 ${i > 0 ? "border-t border-black/[0.06] dark:border-white/[0.06]" : ""}`}
                  style={{ animation: "mmm-rise 0.5s ease both", animationDelay: `${i * 0.09}s` }}
                >
                  <span
                    className="relative flex w-12 h-12 items-center justify-center rounded-full text-[22px] shadow-sm transition-transform duration-200 group-hover:scale-110"
                    style={{ background: tint.bg }}
                    aria-hidden="true"
                  >
                    {done ? <CheckIcon className="w-6 h-6 text-[#3E7A2E]" /> : cl.icon}
                    {done && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#7BC74D] ring-2 ring-[#DCEDC0] dark:ring-[#1B2D1E]" />
                    )}
                  </span>
                  <span className="text-[16px] font-bold text-[#2A3A20] dark:text-[#DCEAD2] truncate" style={quicksand}>
                    {cl.name}
                  </span>
                  <div className="relative h-4 rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                    <div
                      className="relative h-full rounded-full transition-[width] duration-700 ease-out overflow-hidden"
                      style={{ width: `${Math.min(cl.pct, 100)}%`, backgroundImage: `linear-gradient(to right, ${t.bar[0]}, ${t.bar[1]})` }}
                    >
                      <span
                        className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/60 to-transparent"
                        style={{ animation: "bar-shine 1.8s ease-out both", animationDelay: `${0.4 + i * 0.15}s` }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <span className="w-12 text-right text-[16px] font-extrabold" style={{ ...nunito, color: t.text }}>
                    <span className="dark:hidden">{cl.pct}%</span>
                    <span className="hidden dark:inline" style={{ color: t.darkText }}>{cl.pct}%</span>
                  </span>
                  <ChevronButton onClick={() => onOpenCluster(cl.id)} ariaLabel={`Open ${cl.name} cluster`} className="group-hover:translate-x-1" />
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Upcoming Words ──────────────────────────────────── */}
        <div className="relative flex-1 min-w-0 flex flex-col bg-[#E7F2D4] dark:bg-[#172718] px-7 py-6 transition-colors duration-300 overflow-hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-8 w-16 h-16 rounded-full bg-[#7BC74D]/10 dark:bg-[#7BC74D]/8 blur-xl"
            style={{ animation: "float-soft 6s ease-in-out infinite" }}
          />
          <h3 className="m-0 mb-2 text-[24px] font-extrabold text-[#243318] dark:text-[#E4F0D8]" style={nunito}>
            Upcoming Words
          </h3>
          <div aria-hidden="true" className="h-2 w-40 rounded-full bg-white/70 dark:bg-white/10 mb-4" />

          {/*
            Shows a fixed preview of the next 3 upcoming words — no scrolling.
            The arrow always routes to the full word index page (built later),
            so it's not tied to however many words happen to be in the queue.
          */}
          <div className="flex-1 flex items-center gap-5 min-w-0">
            <div className="flex-1 flex gap-4 min-w-0">
              {data.upcomingWords.slice(0, 3).map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => onOpenWord(w.id)}
                  title={`Open “${w.en}” in the index`}
                  className={`
                    flex-1 min-w-0 flex flex-col justify-center gap-0.5 border-none cursor-pointer
                    rounded-2xl bg-white dark:bg-[#0F1E35] pl-4 pr-5 py-2
                    shadow-[0_3px_12px_rgba(0,0,0,0.07)]
                    transition-transform transition-shadow duration-200
                    hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)]
                    ${FOCUS_RING}
                  `}
                  style={{
                    borderLeft: `4px solid ${w.dot}`,
                    animation: "mmm-pop 0.5s cubic-bezier(.34,1.56,.64,1) both",
                    animationDelay: `${0.1 + i * 0.09}s`,
                  }}
                >
                  {i === 0 && (
                    <span
                      className="text-[10px] font-black uppercase tracking-wide text-[#5BA332] dark:text-[#8FD666]"
                      style={nunito}
                    >
                      Next
                    </span>
                  )}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="rounded-full bg-[#EDEFF2] dark:bg-white/10 px-4 py-1.5 text-[16px] font-bold text-[#2D3748] dark:text-[#E8F0F8] truncate min-w-0" style={quicksand}>
                      {w.thai}
                    </span>
                    <span className="truncate min-w-0 text-[14.5px] text-[#5A6A50] dark:text-[#A8BCA0]" style={quicksand}>
                      {w.en}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {/* → full word index page (built later) */}
            <ChevronButton onClick={onOpenIndex} ariaLabel="Open full word index" size="lg" />
          </div>
        </div>
    </section>
  );
}

/* Plain "›" nav arrow — shared by the cluster rows and the upcoming-words index link
   so both stay visually identical and get the same hover/focus behavior for free. */
function ChevronButton({ onClick, ariaLabel, size = "sm", className = "" }) {
  const sizing = size === "lg" ? "w-14 h-full min-h-19 text-[30px]" : "text-[26px]";
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      className={`
        flex items-center justify-center shrink-0 bg-transparent border-none cursor-pointer
        leading-none font-black text-[#5A6A50] dark:text-[#8FA888]
        transition-all duration-200
        hover:text-[#3E7A2E] dark:hover:text-[#A8E06C]
        ${FOCUS_RING} ${sizing} ${className}
      `}
    >
      ›
    </button>
  );
}

function CheckIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 13l4.5 4.5L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* Cuter, more detailed mascot replacing the old abstract splash mark. */
function DogMascot() {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full">
      {/* splash */}
      <path
        d="M60 14 C86 16 104 36 100 62 C97 88 74 104 50 100 C26 96 10 76 14 52 C17 32 38 12 60 14 Z"
        fill="#7BC74D" opacity="0.28"
      />
      {/* ear (back) */}
      <ellipse cx="38" cy="52" rx="13" ry="20" transform="rotate(-18 38 52)" fill="#B98A5E" />
      {/* body */}
      <ellipse cx="62" cy="80" rx="26" ry="20" fill="#E4B683" />
      {/* head */}
      <circle cx="58" cy="48" r="26" fill="#EAC496" />
      {/* ear (front) */}
      <ellipse cx="80" cy="54" rx="11" ry="18" transform="rotate(20 80 54)" fill="#C99A66" />
      {/* snout */}
      <ellipse cx="58" cy="56" rx="12" ry="9" fill="#F5DDBB" />
      <ellipse cx="58" cy="55" rx="4.5" ry="3.5" fill="#4A3420" />
      {/* eyes */}
      <circle cx="49" cy="43" r="2.6" fill="#3A2A18" />
      <circle cx="66" cy="43" r="2.6" fill="#3A2A18" />
      {/* smile */}
      <path d="M52 60 Q58 66 64 60" stroke="#8A5A34" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* collar */}
      <path d="M44 70 Q58 78 74 70" stroke="#E86B8A" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="59" cy="76" r="3" fill="#FFD54A" />
      {/* cheeks */}
      <circle cx="44" cy="52" r="4" fill="#F0A0A0" opacity="0.55" />
      <circle cx="72" cy="52" r="4" fill="#F0A0A0" opacity="0.55" />
    </svg>
  );
}
