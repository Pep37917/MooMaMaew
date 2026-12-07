const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Total Reviews card — lifetime review count + percentile standing.
 * data: { count, periodLabel, percentile }
 */
export default function ReviewsTotalCard({ data }) {
  return (
    <section className="relative flex-1 flex flex-col rounded-[20px] overflow-hidden">

      {/* ── header band ── */}
      <div className="relative flex items-center gap-3 bg-gradient-to-r from-[#F2B0A8] to-[#F9D6CE] dark:from-[#331D18] dark:to-[#2A1712] px-7 py-4 transition-colors duration-300 overflow-hidden">
        <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
          <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#C43E2E" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
        </svg>
        <span className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#C43E2E] dark:text-[#F09384]">
          <TrophyIcon className="w-5.5 h-5.5" />
        </span>
        <div className="relative">
          <h2 className="m-0 text-[23px] font-black text-[#5A2015] dark:text-[#F5DCD6]" style={nunito}>
            Total Reviews
          </h2>
          <p className="m-0 text-[13px] italic text-[#8A4A3C] dark:text-[#C99A88]" style={quicksand}>
            Every review you've logged, added up
          </p>
        </div>
      </div>

      {/* ── body ── */}
      <div className="flex-1 flex flex-col justify-between bg-[#FCEAE6] dark:bg-[#241512] px-7 py-6 transition-colors duration-300">

        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* decorative podium graphic */}
          <div className="shrink-0" style={{ animation: "mmm-rise 0.5s ease both" }}>
            <PodiumIcon className="w-24 h-20" />
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left">
            <p className="m-0 text-[14px] font-bold text-[#8A4A3C] dark:text-[#C99A88]" style={quicksand}>
              In the past {data.periodLabel}, you have completed
            </p>
            <p
              className="m-0 my-1 text-[46px] leading-none font-black text-[#C43E2E] dark:text-[#F09384]"
              style={nunito}
            >
              {data.count.toLocaleString()} <span className="text-[22px] font-extrabold text-[#5A2015] dark:text-[#F5DCD6]">reviews</span>
            </p>
          </div>
        </div>

        {/* percentile is null until the backend defines how it's ranked */}
        {data.percentile != null && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F7D4CC] dark:bg-[#2E1A15] px-4 py-3">
          <span className="text-[20px] shrink-0" aria-hidden="true">🏆</span>
          <p className="m-0 text-[14px] font-bold text-[#5A2015] dark:text-[#F5DCD6]" style={quicksand}>
            You are in the <span className="font-black text-[#C43E2E] dark:text-[#F09384]">top {data.percentile}%</span> of learners this year
          </p>
        </div>
        )}
      </div>
    </section>
  );
}

function TrophyIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" opacity="0.85" />
      <path d="M7 5H4v1a4 4 0 0 0 4 4M17 5h3v1a4 4 0 0 1-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 14.5h4l1 3H9l1-3Z" fill="currentColor" opacity="0.7" />
      <rect x="8" y="17.5" width="8" height="2.2" rx="1.1" fill="currentColor" />
    </svg>
  );
}

function PodiumIcon({ className }) {
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden="true">
      <ellipse cx="70" cy="92" rx="60" ry="7" fill="#C43E2E" opacity="0.1" />
      {/* left block */}
      <rect x="8" y="52" width="34" height="34" rx="5" fill="#F2A28C" />
      <text x="25" y="74" textAnchor="middle" fontSize="16" fontWeight="900" fill="#7A2E1E" fontFamily="'Nunito',sans-serif">2</text>
      {/* center block, tallest */}
      <rect x="53" y="30" width="34" height="56" rx="5" fill="#F5C878" />
      <text x="70" y="60" textAnchor="middle" fontSize="18" fontWeight="900" fill="#7A5410" fontFamily="'Nunito',sans-serif">1</text>
      <circle cx="70" cy="18" r="12" fill="#F5C878" />
      <path d="M62 12l3 6 5-8 5 8 3-6" stroke="#B8791E" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* right block */}
      <rect x="98" y="60" width="34" height="26" rx="5" fill="#E8927E" />
      <text x="115" y="78" textAnchor="middle" fontSize="15" fontWeight="900" fill="#7A2E1E" fontFamily="'Nunito',sans-serif">3</text>
    </svg>
  );
}
