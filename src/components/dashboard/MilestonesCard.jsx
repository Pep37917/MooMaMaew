import MilestoneTile from "./MilestoneTile.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Ongoing Milestones card — achievements nearest to completion.
 * data: { completedCount, totalCount, items: [{ id, icon, title, subtitle, current, target }] }
 */
export default function MilestonesCard({ data, onSeeAll }) {
  return (
    <section className="relative flex-1 flex flex-col rounded-[20px] overflow-hidden">

      {/* ── header band ── */}
      <div className="relative flex items-center justify-between gap-4 flex-wrap bg-gradient-to-r from-[#F5D9A6] to-[#FBEACB] dark:from-[#33280F] dark:to-[#2A210D] px-7 py-4 transition-colors duration-300 overflow-hidden">
        <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
          <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#E2941E" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
        </svg>
        <div className="relative flex items-center gap-3">
          <span className="flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[19px]" aria-hidden="true">
            🏆
          </span>
          <h2 className="m-0 text-[23px] font-black text-[#5A3E10] dark:text-[#F5E6C4]" style={nunito}>
            Ongoing Milestones
          </h2>
          <span
            className="inline-flex items-center rounded-full bg-white dark:bg-[#0F1E35] px-4 py-1.5 text-[15px] font-black text-[#B8791E] dark:text-[#F0C878] shadow-sm"
            style={nunito}
          >
            {data.completedCount}/{data.totalCount}
          </span>
        </div>
        <button
          onClick={onSeeAll}
          className="relative bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#8A5F14] dark:text-[#F0C878] hover:opacity-70 transition-opacity"
          style={quicksand}
        >
          See All <span aria-hidden="true">›</span>
        </button>
      </div>

      {/* ── body ── */}
      <div className="relative flex-1 bg-[#FCF1DC] dark:bg-[#241C0E] px-7 py-5 transition-colors duration-300 overflow-hidden">
        <svg aria-hidden="true" viewBox="0 0 80 80" className="pointer-events-none absolute -bottom-6 -left-6 w-24 h-24 opacity-30 dark:opacity-15">
          <circle cx="40" cy="40" r="38" fill="none" stroke="#E2941E" strokeWidth="2" strokeDasharray="3 7" />
        </svg>
        <p className="relative m-0 mb-4 text-[13px] italic text-[#8A6A38] dark:text-[#C9B488]" style={quicksand}>
          You're close — a few more pushes and these are yours!
        </p>

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-4">
          {data.items.map((m, i) => (
            <MilestoneTile key={m.id} milestone={m} delay={i * 0.1} />
          ))}
        </div>
      </div>
    </section>
  );
}
