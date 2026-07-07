const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Ongoing Milestones card — achievements nearest to completion.
 * data: { completedCount, totalCount, items: [{ id, icon, title, subtitle, current, target }] }
 */
export default function MilestonesCard({ data, onSeeAll }) {
  return (
    <section className="relative flex-1 flex flex-col rounded-[28px] overflow-hidden">

      {/* ── header band ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap bg-gradient-to-r from-[#F5D9A6] to-[#FBEACB] dark:from-[#33280F] dark:to-[#2A210D] px-7 py-4 transition-colors duration-300">
        <div className="flex items-center gap-3">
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
          className="bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#8A5F14] dark:text-[#F0C878] hover:opacity-70 transition-opacity"
          style={quicksand}
        >
          See All <span aria-hidden="true">›</span>
        </button>
      </div>

      {/* ── body ── */}
      <div className="flex-1 bg-[#FCF1DC] dark:bg-[#241C0E] px-7 py-5 transition-colors duration-300">
        <p className="m-0 mb-4 text-[13px] italic text-[#8A6A38] dark:text-[#C9B488]" style={quicksand}>
          You're close — a few more pushes and these are yours!
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {data.items.map((m, i) => {
            const pct = Math.min(100, Math.round((m.current / m.target) * 100));
            return (
              <div
                key={m.id}
                className="rounded-2xl bg-white dark:bg-[#0F1E35] px-4 py-4 shadow-[0_3px_12px_rgba(0,0,0,0.06)] transition-transform duration-200 hover:-translate-y-1"
                style={{ animation: "mmm-rise 0.5s ease both", animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-center gap-3 mb-2.5">
                  <span className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-full bg-[#FBEACB] dark:bg-white/10 text-[20px] shadow-sm">
                    {pct >= 100 && (
                      <span
                        className="absolute inset-0 rounded-full bg-[#F5A353]"
                        style={{ animation: "glow-pulse 2.2s ease-in-out infinite" }}
                      />
                    )}
                    <span className="relative">{m.icon}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[15px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] truncate" style={nunito}>
                      {m.title}
                    </p>
                    <p className="m-0 text-[12.5px] text-[#8A94A0] dark:text-[#9AAAC0] truncate" style={quicksand}>
                      {m.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12px] font-bold text-[#B8791E] dark:text-[#F0C878]" style={quicksand}>
                    {m.current}/{m.target}
                  </span>
                  <span className="text-[12px] font-bold text-[#B8791E] dark:text-[#F0C878]" style={quicksand}>
                    {pct}%
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden">
                  <div
                    className="relative h-full rounded-full transition-[width] duration-700 ease-out overflow-hidden bg-linear-to-r from-[#E2941E] to-[#F5C878]"
                    style={{ width: `${pct}%` }}
                  >
                    <span
                      className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/70 to-transparent"
                      style={{ animation: "bar-shine 1.8s ease-out both", animationDelay: `${0.4 + i * 0.15}s` }}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
