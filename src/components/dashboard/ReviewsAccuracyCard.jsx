import { useState } from "react";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

const RANGES = [
  { key: "week",  label: "Week" },
  { key: "month", label: "Month" },
  { key: "year",  label: "Year" },
  { key: "allTime", label: "All Time" },
];

const RANGE_TEXT = { week: "week", month: "month", year: "year", allTime: "all time" };

/**
 * Reviews Accuracy card.
 * data: { week, month, year, allTime } — each 0–100, replace with API values per range.
 */
export default function ReviewsAccuracyCard({ data }) {
  const [range, setRange] = useState("week");
  const pct = data[range] ?? 0;

  const R = 52, C = 2 * Math.PI * R;
  const offset = C - (pct / 100) * C;

  return (
    <section className="relative flex flex-col rounded-[20px] overflow-hidden">

        {/* ── header band ── */}
        <div className="relative flex items-center gap-3 bg-gradient-to-r from-[#CFE8A6] to-[#E1F1CB] dark:from-[#1E3323] dark:to-[#182A1D] px-6 py-3 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
            <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#3E7A2E" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
          </svg>
          <span className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#3E7A2E] dark:text-[#A8E06C]">
            <TargetIcon className="w-5.5 h-5.5" />
          </span>
          <div className="relative">
            <h2 className="m-0 text-[23px] font-black text-[#1F3315] dark:text-[#EFF7E8]" style={nunito}>
              Reviews Accuracy
            </h2>
            <p className="m-0 text-[13px] italic text-[#4A6A38] dark:text-[#A8BCA0]" style={quicksand}>
              How precise you have been with your reviews?
            </p>
          </div>
        </div>

        {/* ── body ── */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#EDF6E1] dark:bg-[#15251A] px-6 py-7 transition-colors duration-300">
          {/* donut */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" stroke="currentColor" className="text-black/8 dark:text-white/10" strokeWidth="10" />
              <circle
                key={range}
                cx="60" cy="60" r={R} fill="none" stroke="#3E7A2E" strokeWidth="10" strokeLinecap="round"
                style={{
                  "--ring-len": C, "--ring-off": offset,
                  strokeDasharray: C, strokeDashoffset: C,
                  animation: "ring-draw 1s 0.1s cubic-bezier(.34,1,.64,1) forwards",
                }}
              />
            </svg>
            <span className="text-[30px] font-black text-[#243318] dark:text-[#E4F0D8]" style={nunito}>
              {pct}<span className="text-[18px]">%</span>
            </span>
          </div>

          {/* filters + copy */}
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-wrap gap-2 mb-2.5">
              {RANGES.map(r => (
                <button
                  key={r.key}
                  onClick={() => setRange(r.key)}
                  className={`
                    rounded-full px-3.5 py-1 text-[13px] font-bold cursor-pointer transition-colors duration-200 border-none
                    ${range === r.key
                      ? "bg-white dark:bg-[#0F1E35] text-[#243318] dark:text-[#E4F0D8] shadow-sm"
                      : "bg-transparent text-[#5A6A50] dark:text-[#A8BCA0] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C]"}
                  `}
                  style={quicksand}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <p className="m-0 mb-2.5 text-[15px] text-[#3A4A30] dark:text-[#C4D8B8]" style={quicksand}>
              Accuracy with your reviews in the past <span className="font-bold underline decoration-[#7BC74D] decoration-2 underline-offset-2">{RANGE_TEXT[range]}</span>.
            </p>

            <div className="flex items-center gap-3 rounded-2xl bg-[#DCEDC0] dark:bg-[#1B2D1E] px-3.5 py-2.5">
              <span className="text-[20px] shrink-0" aria-hidden="true">✨</span>
              <p className="m-0 text-[14px] font-bold text-[#2A3A20] dark:text-[#DCEAD2]" style={quicksand}>
                {diligenceMessage(pct)}
              </p>
            </div>
          </div>
        </div>
    </section>
  );
}

function diligenceMessage(pct) {
  if (pct >= 90) return "It seems you've been diligent with your studies, keep going!";
  if (pct >= 75) return "Solid progress — a little more practice and you'll nail it.";
  return "Room to grow — try slowing down on your next review session.";
}

function TargetIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.28" />
      <circle cx="12" cy="12" r="5.5" fill="currentColor" opacity="0.55" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}
