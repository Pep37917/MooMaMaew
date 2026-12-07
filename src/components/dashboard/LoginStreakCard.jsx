const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Login Streak card.
 * data: { days, bestStreak, since, weekDays: [{label, state}] } — state: "done" | "today" | "missed"
 */
export default function LoginStreakCard({ data }) {
  return (
    <section data-tour="streak" className="relative flex-1 flex flex-col rounded-[20px] overflow-hidden">

      {/* ── header band ── */}
      <div className="relative flex items-center justify-between gap-4 flex-wrap bg-gradient-to-r from-[#CFE8A6] to-[#E1F1CB] dark:from-[#1E3323] dark:to-[#182A1D] px-7 py-4 transition-colors duration-300 overflow-hidden">
        <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
          <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#1E8C63" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
        </svg>
        <div className="relative flex items-center gap-3">
          <span className="flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[17px]" aria-hidden="true">
            🔥
          </span>
          <div>
            <h2 className="m-0 text-[23px] font-black text-[#1F3315] dark:text-[#EFF7E8]" style={nunito}>
              Login Streak
            </h2>
            <p className="m-0 mt-0.5 text-[13px] italic text-[#4A6A38] dark:text-[#A8BCA0]" style={quicksand}>
              See you tomorrow!
            </p>
          </div>
        </div>
        <span
          className="relative inline-flex items-center rounded-full bg-white dark:bg-[#0F1E35] px-5 py-2 text-[20px] font-black text-[#1E8C63] dark:text-[#7BE0B0] shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
          style={nunito}
        >
          {data.days} days
        </span>
      </div>

      {/* ── body ── */}
      <div className="flex-1 flex flex-col justify-between bg-[#EDF6E1] dark:bg-[#15251A] px-7 py-5 transition-colors duration-300">

        {/* week strip */}
        <div>
          <div className="grid grid-cols-5 mb-2">
            {data.weekDays.map(d => (
              <span
                key={d.label}
                className={`text-center text-[13px] ${d.state === "today" ? "font-black text-[#1E8C63] dark:text-[#7BE0B0]" : "font-semibold text-[#5A6A50] dark:text-[#A8BCA0]"}`}
                style={quicksand}
              >
                {d.label}
              </span>
            ))}
          </div>
          <div className="relative grid grid-cols-5 rounded-2xl bg-gradient-to-b from-[#AEE0EC] to-[#C4EAF2] dark:from-[#123240] dark:to-[#0E2A38] px-2 py-4 overflow-hidden">
            {/* simple fisher on the far-left bank */}
            <svg viewBox="0 0 30 40" className="pointer-events-none absolute left-1 bottom-1 w-6 h-8 opacity-90 z-10" aria-hidden="true">
              <ellipse cx="15" cy="34" rx="12" ry="4" fill="#7FB88F" />
              <rect x="12" y="16" width="6" height="12" rx="3" fill="#4E86C4" />
              <circle cx="15" cy="12" r="4" fill="#E8C9A0" />
              <line x1="18" y1="16" x2="28" y2="6" stroke="#6B4A2A" strokeWidth="1.2" />
            </svg>

            {/* water particles */}
            <span className="pointer-events-none absolute w-1 h-1 rounded-full bg-white/70 top-2 left-[22%]" style={{ animation: "sparkle 2.4s ease-in-out infinite", animationDelay: "0.2s" }} aria-hidden="true" />
            <span className="pointer-events-none absolute w-1.5 h-1.5 rounded-full bg-white/60 bottom-3 left-[38%]" style={{ animation: "sparkle 3s ease-in-out infinite", animationDelay: "0.9s" }} aria-hidden="true" />
            <span className="pointer-events-none absolute w-1 h-1 rounded-full bg-white/70 top-3 left-[57%]" style={{ animation: "sparkle 2.7s ease-in-out infinite", animationDelay: "1.4s" }} aria-hidden="true" />
            <span className="pointer-events-none absolute w-1 h-1 rounded-full bg-white/60 bottom-2 left-[78%]" style={{ animation: "sparkle 3.3s ease-in-out infinite", animationDelay: "0.5s" }} aria-hidden="true" />

            {/* bare lily pads, no flower — just scattered on the water */}
            <PlainLilyPad className="absolute left-[16%] bottom-1.5 w-5 opacity-80" />
            <PlainLilyPad className="absolute left-[46%] top-1.5 w-4 opacity-70" />
            <PlainLilyPad className="absolute left-[68%] bottom-2 w-4.5 opacity-75" />

            {/* a little fish, lazily drifting */}
            <FishIcon className="absolute left-[30%] bottom-2.5 w-5 opacity-80" style={{ animation: "float-soft 4.5s ease-in-out infinite", animationDelay: "0.6s" }} />

            {data.weekDays.map((d, i) => (
              <div key={d.label} className={`relative z-10 flex items-center justify-center ${d.state === "missed" ? "opacity-30 grayscale" : ""}`} title={d.state === "missed" ? "Missed" : undefined}>
                <LotusIcon glow={d.state === "today"} delay={`${i * 0.1}s`} />
              </div>
            ))}
          </div>
        </div>

        {/* footer stats */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <Stat label="Best Streak" value={`${data.bestStreak} days`} />
          <Stat label="Since" value={data.since} />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <span className="inline-block rounded-full bg-white dark:bg-[#0F1E35] px-4 py-1.5 text-[13px] font-extrabold text-[#3A4A30] dark:text-[#C4D8B8] shadow-sm" style={nunito}>
        {label}
      </span>
      <p className="m-0 mt-2 pl-1 text-[15px] font-bold text-[#243318] dark:text-[#E4F0D8]" style={quicksand}>
        {value}
      </p>
    </div>
  );
}

function LotusIcon({ glow, delay }) {
  const petal = glow ? "#EC6FA0" : "#8FBFA0";
  const center = glow ? "#FFD54A" : "#C4DECC";
  return (
    <svg width="50" height="42" viewBox="0 0 40 34">
      {glow && (
        <ellipse
          cx="20" cy="22" rx="17" ry="11" fill="#7BC74D"
          style={{ animation: "glow-pulse 2.2s ease-in-out infinite", animationDelay: delay }}
        />
      )}
      <ellipse cx="20" cy="25" rx="13" ry="5" fill={glow ? "#2A6A44" : "#5A9070"} opacity="0.85" />
      <ellipse cx="20" cy="17" rx="3.4" ry="7" fill={petal} />
      <ellipse cx="14" cy="19" rx="3" ry="6" fill={petal} transform="rotate(-32 14 19)" />
      <ellipse cx="26" cy="19" rx="3" ry="6" fill={petal} transform="rotate(32 26 19)" />
      <circle cx="20" cy="19" r="2.4" fill={center} />
    </svg>
  );
}

/* A bare lily pad with no flower — just scattered background texture on the water. */
function PlainLilyPad({ className }) {
  return (
    <svg viewBox="0 0 40 20" className={className} aria-hidden="true">
      <ellipse cx="20" cy="12" rx="13" ry="5" fill="#5A9070" />
      <path d="M20 12 L30 9" stroke="#4A7A5C" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

/* A tiny, simple fish silhouette drifting in the background. */
function FishIcon({ className, style }) {
  return (
    <svg viewBox="0 0 30 16" className={className} style={style} aria-hidden="true">
      <ellipse cx="14" cy="8" rx="9" ry="4.5" fill="#5B9FD6" opacity="0.75" />
      <path d="M23 8 L30 3 L30 13 Z" fill="#5B9FD6" opacity="0.75" />
      <circle cx="9" cy="7" r="1" fill="#1E3540" opacity="0.6" />
    </svg>
  );
}
