const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * "Not confident?" prompt card — nudges the user toward extra practice.
 * onExtraReviews / onSunsettedWords are placeholders — wire to real routes later:
 *   onExtraReviews    → queue of lowest-accuracy words across all clusters
 *   onSunsettedWords  → words that haven't been reviewed in a long time
 */
export default function ExtraReviewsCard({ onExtraReviews, onSunsettedWords }) {
  return (
    <section className="relative flex-1 flex flex-col rounded-[20px] overflow-hidden">

      {/* ── header band ── */}
      <div className="relative flex items-center gap-3 bg-gradient-to-r from-[#F2C4AE] to-[#F8DAC9] dark:from-[#33261A] dark:to-[#2A1F15] px-7 py-4 transition-colors duration-300 overflow-hidden">
        <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
          <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#D97A4E" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
        </svg>
        <span className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#D97A4E] dark:text-[#F0A377]">
          <BookIcon className="w-5.5 h-5.5" />
        </span>
        <div className="relative">
          <h2 className="m-0 text-[23px] font-black text-[#3A2415] dark:text-[#F5E4D6]" style={nunito}>
            Not confident?
          </h2>
          <p className="m-0 text-[13px] italic text-[#8A5A3C] dark:text-[#C9A688]" style={quicksand}>
            Get some extra studies in
          </p>
        </div>
      </div>

      {/* ── body ── */}
      <div className="flex-1 flex flex-col justify-between bg-[#FBE9DD] dark:bg-[#241A12] px-7 py-5 transition-colors duration-300">

        {/* decorative graphic — fixed height so Safari can't stretch the SVG */}
        <div className="flex items-center justify-center py-1">
          <svg viewBox="0 0 200 110" width="200" height="110" className="max-w-full h-auto" aria-hidden="true">
            <ellipse cx="100" cy="95" rx="90" ry="12" fill="#8A6A50" opacity="0.12" />
            {/* book stack, left */}
            <rect x="28" y="60" width="46" height="12" rx="3" fill="#6FA8D6" />
            <rect x="32" y="48" width="42" height="12" rx="3" fill="#E29B5C" />
            <rect x="30" y="36" width="44" height="12" rx="3" fill="#7BC98A" />
            {/* dog, center */}
            <ellipse cx="112" cy="70" rx="30" ry="20" fill="#D9A876" />
            <circle cx="112" cy="48" r="17" fill="#D9A876" />
            <path d="M97 36 Q92 20 100 32 Z" fill="#B8875A" />
            <path d="M127 36 Q132 20 124 32 Z" fill="#B8875A" />
            <circle cx="106" cy="47" r="1.8" fill="#3A2A18" />
            <circle cx="118" cy="47" r="1.8" fill="#3A2A18" />
            <path d="M104 54 Q112 59 120 54" stroke="#3A2A18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {/* open book, right */}
            <path d="M148 58 L172 52 L172 74 L148 80 Z" fill="#F5F5F0" stroke="#D9A876" strokeWidth="1.5" />
            <path d="M148 58 L124 52 L124 74 L148 80 Z" fill="#FFFFFF" stroke="#D9A876" strokeWidth="1.5" />
          </svg>
        </div>

        {/* actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onExtraReviews}
            className="
              flex items-center gap-2.5 rounded-2xl bg-white dark:bg-[#0F1E35] px-4 py-3
              shadow-[0_3px_12px_rgba(0,0,0,0.06)] transition-all duration-200 cursor-pointer border-none text-left
              hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.1)]
            "
          >
            <span className="flex w-8 h-8 shrink-0 items-center justify-center rounded-full bg-[#EDEFF2] dark:bg-white/10 text-[#3A4658] dark:text-[#D6E2F0] text-[17px] font-black">
              +
            </span>
            <span className="text-[14px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] leading-tight" style={nunito}>
              Extra<br />Reviews
            </span>
          </button>

          <button
            onClick={onSunsettedWords}
            className="
              flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F6C98A] to-[#F5B06A] dark:from-[#3A2A18] dark:to-[#33240F] px-4 py-3
              shadow-[0_3px_12px_rgba(0,0,0,0.06)] transition-all duration-200 cursor-pointer border-none text-left
              hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.1)]
            "
          >
            <span className="flex w-8 h-8 shrink-0 items-center justify-center rounded-full bg-white/80 dark:bg-white/10 text-[#E0722E]">
              <SunsetIcon className="w-4.5 h-4.5" />
            </span>
            <span className="text-[14px] font-extrabold italic text-[#9A3E14] dark:text-[#F0A377] leading-tight" style={nunito}>
              Sunsetted<br />Words
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

function BookIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11a2 2 0 0 1 2 2v15.5a1 1 0 0 0-1-1H5.5A1.5 1.5 0 0 0 4 21V4.5Z" fill="currentColor" />
      <path d="M20 4.5A1.5 1.5 0 0 0 18.5 3H13a2 2 0 0 0-2 2v15.5a1 1 0 0 1 1-1h6.5a1.5 1.5 0 0 1 1.5 1.5V4.5Z" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

function SunsetIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M12 8a5 5 0 0 1 5 5H7a5 5 0 0 1 5-5Z" fill="currentColor" />
      <path d="M2 15h20M4 18.5h16M6.5 21.5h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
