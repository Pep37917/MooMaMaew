const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Single achievement tile — shared by the compact "Ongoing Milestones" dashboard
// card and the full MilestonesPage, so both stay visually identical.
export default function MilestoneTile({ milestone: m, delay = 0 }) {
  const pct = Math.min(100, Math.round((m.current / m.target) * 100));
  return (
    <div
      className="rounded-2xl bg-white dark:bg-[#0F1E35] px-4 py-4 shadow-[0_3px_12px_rgba(0,0,0,0.06)] transition-transform duration-200 hover:-translate-y-1"
      style={{ animation: "mmm-rise 0.5s ease both", animationDelay: `${delay}s` }}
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
            style={{ animation: "bar-shine 1.8s ease-out both", animationDelay: `${0.4 + delay}s` }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
