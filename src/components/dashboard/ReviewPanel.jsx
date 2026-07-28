import ContinueButton from "./ContinueButton.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

const reviewsLeft = (n) => `${n} review${n === 1 ? "" : "s"} left`;

/**
 * Right panel — Reviews + Alternative Review.
 * reviews:   { remaining, streakDays, commonMistakes: [{id, thai, en, accuracy}] }
 * altReview: { remaining, streakDays }
 */
export default function ReviewPanel({ reviews, altReview, onContinueReview, onContinueAlt, onSeeAllIndex, onOpenWord }) {
  return (
    <div className="flex flex-col gap-5 flex-1">

      {/* ══ Card A — Reviews + Common Mistakes ═══════════════ */}
      <section data-tour="reviews" className="relative rounded-[20px] overflow-hidden">

          {/* header zone */}
          <div className="relative bg-[#D3F0F6] dark:bg-[#10222E] px-7 pt-6 pb-5 transition-colors duration-300 overflow-hidden">
            {/* decorative shapes — placeholders filling empty space */}
            <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
              <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#3388AA" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
            </svg>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-16 w-14 h-14 rounded-full bg-[#3388AA]/10 dark:bg-[#3388AA]/10 blur-lg"
              style={{ animation: "float-soft 5.5s ease-in-out infinite" }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-20 right-6 w-2.5 h-2.5 rounded-full bg-[#7BC9E2]"
              style={{ animation: "sparkle 2.6s ease-in-out infinite", animationDelay: "0.4s" }}
            />

            <div className="flex items-center justify-between gap-4 flex-wrap">
              <TitleWithCount title="Reviews" count={reviews.remaining} countLabel="Reviews remaining" />
              <StreakPill days={reviews.streakDays} />
            </div>
            <p className="relative mt-2.5 mb-1 text-[15px] leading-relaxed text-[#3E5A64] dark:text-[#A9C4CE]" style={quicksand}>
              You still havent revised these concepts.
            </p>
            <p className="relative mt-0 mb-4 text-[13px] font-bold text-[#2F9BBB] dark:text-[#7BD0E8]" style={quicksand}>
              {reviewsLeft(reviews.remaining)}
            </p>
            <ContinueButton onClick={onContinueReview} />
          </div>

          {/* common mistakes zone */}
          <div className="relative bg-[#DFF3F8] dark:bg-[#132836] px-7 py-5 transition-colors duration-300 overflow-hidden">
            <svg aria-hidden="true" viewBox="0 0 80 80" className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 opacity-30 dark:opacity-15">
              <circle cx="40" cy="40" r="38" fill="none" stroke="#3388AA" strokeWidth="2" strokeDasharray="3 7" />
            </svg>
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="m-0 text-[19px] font-extrabold text-[#1E3540] dark:text-[#DFF0F6]" style={nunito}>
                Common Mistakes
              </h3>
              <button
                onClick={onSeeAllIndex}
                className="bg-transparent border-none cursor-pointer text-[14px] font-bold text-[#3E5A64] dark:text-[#A9C4CE] hover:text-[#2F9BBB] dark:hover:text-[#7BD0E8] transition-colors"
                style={quicksand}
              >
                See All <span aria-hidden="true">›</span>
              </button>
            </div>
            <div aria-hidden="true" className="h-1.5 w-40 rounded-full bg-white/70 dark:bg-white/10 mb-4" />

            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
              {reviews.commonMistakes.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => onOpenWord(m.id)}
                  title={`Open “${m.en}” in the index`}
                  className="
                    group flex items-center gap-3 border-none cursor-pointer text-left
                    rounded-2xl bg-white dark:bg-[#0F1E35] p-2
                    shadow-[0_3px_12px_rgba(0,0,0,0.07)]
                    transition-all duration-200
                    hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)]
                  "
                  style={{ animation: "mmm-pop 0.5s cubic-bezier(.34,1.56,.64,1) both", animationDelay: `${0.1 + i * 0.09}s` }}
                >
                  <span
                    className="flex flex-col items-center justify-center shrink-0 w-15 rounded-xl py-2 text-white transition-transform duration-200 group-hover:scale-105"
                    style={{ background: accuracyColor(m.accuracy) }}
                  >
                    <span className="text-[17px] font-black leading-none" style={nunito}>{m.accuracy}%</span>
                    <span className="text-[9px] font-bold mt-0.5 opacity-90 tracking-wide" style={quicksand}>Accuracy</span>
                  </span>
                  <span className="flex flex-col gap-1 min-w-0">
                    <span className="self-start rounded-full bg-[#EDEFF2] dark:bg-white/10 px-3 py-0.5 text-[14px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>
                      {m.thai}
                    </span>
                    <span className="pl-1 text-[13px] text-[#5A6A70] dark:text-[#9FB6C0] truncate" style={quicksand}>
                      {m.en}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
      </section>

      {/* ══ Card B — Alternative Review ══════════════════════ */}
      <section data-tour="alt-review" className="relative flex-1 flex flex-col rounded-[20px] overflow-hidden bg-[#C9ECF4] dark:bg-[#0E2430] px-7 pt-6 pb-5 transition-colors duration-300">

          {/* decorative dotted orbit, corner flourish */}
          <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -bottom-8 -right-8 w-44 h-32 opacity-40 dark:opacity-20">
            <circle cx="90" cy="60" r="34" fill="none" stroke="#3388AA" strokeWidth="2" strokeDasharray="1 8" />
            <circle cx="90" cy="60" r="20" fill="none" stroke="#3388AA" strokeWidth="1.5" strokeDasharray="1 6" opacity="0.7" />
          </svg>

          <div>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <TitleWithCount
                title="Alternative Review"
                count={altReview.remaining}
                countLabel="Alternative reviews remaining"
                accent
              />
              <StreakPill days={altReview.streakDays} />
            </div>
            <p className="mt-2.5 mb-1 text-[15px] leading-relaxed text-[#3E5A64] dark:text-[#A9C4CE]" style={quicksand}>
              Time to put your skills to the test!
            </p>
            <p className="mt-0 text-[13px] font-bold text-[#2F9BBB] dark:text-[#7BD0E8]" style={quicksand}>
              {reviewsLeft(altReview.remaining)}
            </p>
          </div>

          {/* ── graphic slot — drop the custom artwork in here ── */}
          <div className="relative flex-1 flex items-center justify-center min-h-24 my-2">
            {/* playful placeholder shape — swap for the real graphic */}
            <div className="relative w-24 h-20" aria-hidden="true">
              <svg
                viewBox="0 0 90 70" className="absolute inset-0 w-full h-full"
                style={{ animation: "float-soft 4.5s ease-in-out infinite" }}
              >
                <rect x="8" y="10" width="54" height="42" rx="8" fill="#FFFFFF" opacity="0.55" transform="rotate(-6 35 31)" />
                <rect x="20" y="16" width="54" height="42" rx="8" fill="#FFFFFF" opacity="0.9" />
                <circle cx="34" cy="30" r="6" fill="#F5AFC0" />
                <path d="M22 50 L38 36 L48 46 L60 30 L72 50 Z" fill="#7BC9E2" opacity="0.7" />
              </svg>
              <span
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-white"
                style={{ animation: "sparkle 2.8s ease-in-out infinite", animationDelay: "0.5s" }}
              />
            </div>
          </div>

          {/* the section is flex-col, so without self-start the button's transparent
              outer box stretches full-width, leaving its shadow visible as a stray
              border trailing off to the right */}
          <ContinueButton onClick={onContinueAlt} className="self-start" />
      </section>
    </div>
  );
}

/* Title pill with the remaining-count tag peeking out behind it */
function TitleWithCount({ title, count, countLabel, accent = false }) {
  return (
    <div className="flex items-center">
      <span
        className={
          accent
            ? "relative z-10 rounded-xl bg-linear-to-r from-[#54B3D6] to-[#7BC9E2] px-5 py-2 text-[21px] font-black text-white shadow-[0_4px_14px_rgba(60,150,190,0.4)]"
            : "relative z-10 rounded-xl bg-white dark:bg-[#0F1E35] px-5 py-2 text-[21px] font-black text-[#1E3540] dark:text-[#DFF0F6] shadow-[0_3px_10px_rgba(0,0,0,0.08)]"
        }
        style={nunito}
      >
        {title}
      </span>
      <span
        title={countLabel}
        className="relative -ml-2 rounded-r-lg bg-[#A5D8E6] dark:bg-[#1A3A4C] pl-4 pr-3 py-1.5 text-[17px] font-black text-[#1E4A5C] dark:text-[#9FD8EC]"
        style={nunito}
      >
        {count}
      </span>
    </div>
  );
}

function StreakPill({ days }) {
  return (
    <span className="inline-flex items-stretch rounded-lg overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
      <span className="bg-[#6FC8DE] dark:bg-[#1A5A70] px-3 py-1.5 text-[13px] font-bold text-white flex items-center" style={quicksand}>
        Current Streak
      </span>
      <span className="bg-white dark:bg-[#0F1E35] px-2.5 py-1.5 text-[14px] font-black text-[#1E3540] dark:text-[#DFF0F6] flex items-center gap-1" style={nunito}>
        {days} <span className="text-[9px] font-bold opacity-70">Days</span>
      </span>
    </span>
  );
}

function accuracyColor(pct) {
  if (pct >= 85) return "#7BC74D";
  if (pct >= 65) return "#F5A353";
  return "#F06A6A";
}
