const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Full-width band — progress across every word cluster (not just today's).
 * data: { completedCount, totalCount, clusters: [{id, name, icon, pct, words:[{id,thai,en,pct}]}] }
 */
export default function ClusterCompletionBand({ data, onSeeAll, onOpenCluster }) {
  return (
    <section data-tour="clusters" className="relative rounded-[20px] overflow-hidden">

        {/* ── header band ── */}
        <div className="relative flex items-center justify-between gap-4 flex-wrap bg-gradient-to-r from-[#F2B2CE] to-[#F9D3E1] dark:from-[#331521] dark:to-[#2A1119] px-7 py-4 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
            <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#B23D74" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
          </svg>
          <div className="relative flex items-center gap-3">
            <span className="flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#B23D74] dark:text-[#F0A3C4]">
              <ClusterIcon className="w-5.5 h-5.5" />
            </span>
            <h2 className="m-0 text-[23px] font-black text-[#4A1E32] dark:text-[#F5DCE6]" style={nunito}>
              Clusters towards Completion
            </h2>
            <span
              className="inline-flex items-center rounded-full bg-white dark:bg-[#0F1E35] px-4 py-1.5 text-[15px] font-black text-[#B23D74] dark:text-[#F0A3C4] shadow-sm"
              style={nunito}
            >
              {data.completedCount}/{data.totalCount}
            </span>
          </div>
          <button
            onClick={onSeeAll}
            className="relative bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#7A2A4E] dark:text-[#F0A3C4] hover:opacity-70 transition-opacity"
            style={quicksand}
          >
            See all <span aria-hidden="true">›</span>
          </button>
        </div>

        {/* ── body ── */}
        <div className="relative bg-[#FCE4EC] dark:bg-[#231018] px-7 py-5 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 80 80" className="pointer-events-none absolute -bottom-6 -right-6 w-24 h-24 opacity-30 dark:opacity-15">
            <circle cx="40" cy="40" r="38" fill="none" stroke="#B23D74" strokeWidth="2" strokeDasharray="3 7" />
          </svg>
          <div className="relative flex gap-5 overflow-x-auto pb-2 -mx-2 px-2 snap-x snap-mandatory">
            {data.clusters.map((cl, i) => (
              <ClusterGroup key={cl.id} cluster={cl} index={i} onOpen={() => onOpenCluster(cl.id)} />
            ))}
          </div>
        </div>
    </section>
  );
}

function ClusterIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="8" cy="8" r="4.5" fill="currentColor" opacity="0.55" />
      <circle cx="16.5" cy="8.5" r="3.6" fill="currentColor" opacity="0.75" />
      <circle cx="12" cy="16" r="4.2" fill="currentColor" />
    </svg>
  );
}

function ClusterGroup({ cluster, index, onOpen }) {
  const R = 30, C = 2 * Math.PI * R;
  const offset = C - (cluster.pct / 100) * C;

  return (
    <div
      className="flex items-center gap-5 shrink-0 snap-start"
      style={{ animation: "mmm-rise 0.5s ease both", animationDelay: `${index * 0.1}s` }}
    >
      <div className="flex flex-col items-center gap-2 shrink-0">
        <span
          className="inline-block rounded-full bg-white dark:bg-[#0F1E35] px-3.5 py-1 text-[13px] font-extrabold text-[#4A1E32] dark:text-[#F5DCE6] shadow-sm"
          style={nunito}
        >
          {cluster.name}
        </span>
        <div className="relative w-18 h-18 flex items-center justify-center">
          <svg viewBox="0 0 76 76" className="absolute inset-0 w-full h-full -rotate-90">
            <circle cx="38" cy="38" r={R} fill="none" stroke="currentColor" className="text-black/8 dark:text-white/10" strokeWidth="6" />
            <circle
              cx="38" cy="38" r={R} fill="none" stroke="#7BC74D" strokeWidth="6" strokeLinecap="round"
              style={{
                "--ring-len": C, "--ring-off": offset,
                strokeDasharray: C, strokeDashoffset: C,
                animation: "ring-draw 1s 0.2s cubic-bezier(.34,1,.64,1) forwards",
              }}
            />
          </svg>
          <span className="flex w-11 h-11 items-center justify-center rounded-full bg-white dark:bg-[#0F1E35] text-[18px] shadow-sm">
            {cluster.icon}
          </span>
        </div>
        <span className="text-[13px] font-extrabold text-[#B23D74] dark:text-[#F0A3C4]" style={nunito}>{cluster.pct}%</span>
      </div>

      <div className="grid grid-cols-3 grid-rows-2 gap-2.5">
        {cluster.words.map(w => (
          <div key={w.id} className="w-24 rounded-xl bg-white dark:bg-[#0F1E35] px-2.5 py-2 shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
            <div className="text-[13px] font-bold text-[#2D3748] dark:text-[#E8F0F8] truncate" style={quicksand}>{w.thai}</div>
            <div className="text-[11px] text-[#8A94A0] dark:text-[#7A8CA0] truncate mb-1.5" style={quicksand}>{w.en}</div>
            <div className="h-1.5 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-linear-to-r from-[#4E9A46] to-[#7BC74D] transition-[width] duration-700" style={{ width: `${w.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={onOpen}
        aria-label={`Open ${cluster.name} cluster`}
        className="
          flex w-9 h-9 shrink-0 items-center justify-center rounded-full border-none cursor-pointer
          bg-white/85 dark:bg-white/10 text-[#8A4A66] dark:text-[#D6A4BC] text-[16px] font-black
          shadow-sm transition-all duration-200
          hover:bg-[#B23D74] hover:text-white hover:shadow-[0_4px_12px_rgba(178,61,116,0.4)]
        "
      >
        ›
      </button>
    </div>
  );
}
