const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Full-width band — headline progress stats (comprehension %, reading %, lessons %).
 * data: stats: [{ id, icon, label, pct, caption, from, to, text }]
 *   from/to — hex pair for the stat's accent gradient, text — accent text color
 */
export default function ProgressStatsBand({ data }) {
  return (
    <section className="relative rounded-[20px] overflow-hidden bg-gradient-to-r from-[#EFF3D2] via-[#E2F0DE] to-[#D3E7F1] dark:from-[#1B2418] dark:via-[#182620] dark:to-[#132430] transition-colors duration-300">

      {/* decorative sparkle dots, consistent with dashboard ambience */}
      <span className="pointer-events-none absolute top-5 right-10 w-2 h-2 rounded-full bg-white/70" style={{ animation: "sparkle 3s ease-in-out infinite", animationDelay: "0.4s" }} aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-7 left-14 w-1.5 h-1.5 rounded-full bg-white/60" style={{ animation: "sparkle 2.6s ease-in-out infinite", animationDelay: "1.1s" }} aria-hidden="true" />
      <span className="pointer-events-none absolute top-10 left-1/2 w-1.5 h-1.5 rounded-full bg-white/50" style={{ animation: "sparkle 3.4s ease-in-out infinite", animationDelay: "0.8s" }} aria-hidden="true" />

      <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4 px-7 sm:px-8 py-8">
        {data.stats.map((s, i) => (
          <div
            key={s.id}
            className={`flex flex-col gap-3 ${i > 0 ? "sm:border-l sm:border-black/[0.08] dark:sm:border-white/[0.08] sm:pl-6" : ""}`}
            style={{ animation: "mmm-rise 0.6s ease both", animationDelay: `${i * 0.12}s` }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="flex w-9 h-9 shrink-0 items-center justify-center rounded-full bg-white/70 dark:bg-white/10 shadow-sm"
                style={{ color: s.text }}
              >
                <StatIcon kind={s.icon} className="w-4.5 h-4.5" />
              </span>
              <span className="text-[14px] font-bold text-[#3A4A30] dark:text-[#C4D8B8]" style={quicksand}>
                {s.label}
              </span>
            </div>

            <span
              className="text-[52px] sm:text-[46px] leading-none font-black bg-clip-text text-transparent"
              style={{ ...nunito, backgroundImage: `linear-gradient(to right, ${s.from}, ${s.to})` }}
            >
              {s.pct}%
            </span>

            <span className="text-[15px] font-bold text-[#243318] dark:text-[#E4F0D8]" style={quicksand}>
              {s.caption}
            </span>

            <div className="relative h-2 rounded-full bg-white/60 dark:bg-white/10 overflow-hidden">
              <div
                className="relative h-full rounded-full transition-[width] duration-700 ease-out overflow-hidden"
                style={{ width: `${s.pct}%`, backgroundImage: `linear-gradient(to right, ${s.from}, ${s.to})` }}
              >
                <span
                  className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/70 to-transparent"
                  style={{ animation: "bar-shine 1.8s ease-out both", animationDelay: `${0.5 + i * 0.15}s` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatIcon({ kind, className }) {
  if (kind === "chat") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v7A2.5 2.5 0 0 1 17.5 15H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 12.5v-7Z" fill="currentColor" opacity="0.85" />
      </svg>
    );
  }
  if (kind === "book") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11a2 2 0 0 1 2 2v15.5a1 1 0 0 0-1-1H5.5A1.5 1.5 0 0 0 4 21V4.5Z" fill="currentColor" />
        <path d="M20 4.5A1.5 1.5 0 0 0 18.5 3H13a2 2 0 0 0-2 2v15.5a1 1 0 0 1 1-1h6.5a1.5 1.5 0 0 1 1.5 1.5V4.5Z" fill="currentColor" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M12 2c2.8 2.6 4.4 5.9 4.4 9.6 0 2.8-.9 5.2-2.2 7.1l-2.2 2.3-2.2-2.3c-1.3-1.9-2.2-4.3-2.2-7.1C7.6 7.9 9.2 4.6 12 2Z" fill="currentColor" opacity="0.85" />
      <circle cx="12" cy="10.5" r="2" fill="white" opacity="0.9" />
      <path d="M9 19.5c-1 .8-1.6 2-1.8 3.3 1.3-.4 2.5-1.1 3.3-2.1M15 19.5c1 .8 1.6 2 1.8 3.3-1.3-.4-2.5-1.1-3.3-2.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
