const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * A single cluster "orb" in the scatter field.
 * pos: { top, left } — % of the (square) field container, for the orb's resting slot.
 * size / selectedSize: diameter as % of the field container's width.
 * Each orb establishes its own CSS container (`container-type: inline-size`) so its
 * internal icon/label/% text can be sized in `cqw` — proportional to its own rendered
 * width, whether it's a small mobile orb or a large centered one.
 */
export default function ClusterOrb({ cluster, pos, size: restSize, isSelected, isDimmed, selectedSize, onSelect }) {
  const locked = cluster.status === "locked";
  const mastered = cluster.status === "mastered";
  const size = isSelected ? selectedSize : restSize;

  return (
    <button
      onClick={() => !locked && onSelect(cluster.id)}
      disabled={locked && !isSelected}
      aria-label={locked ? `${cluster.name} — locked` : `${cluster.name} — ${cluster.pct}% complete`}
      className={`
        group absolute flex items-center justify-center rounded-full border-none p-0
        transition-[top,left,width,height,opacity,box-shadow] duration-[550ms]
        [container-type:inline-size]
        ${locked ? "cursor-not-allowed" : "cursor-pointer"}
      `}
      style={{
        top: isSelected ? "50%" : pos.top,
        left: isSelected ? "50%" : pos.left,
        width: `${size}%`,
        height: `${size}%`,
        transform: "translate(-50%,-50%)",
        transitionTimingFunction: "cubic-bezier(.34,1.4,.64,1)",
        zIndex: isSelected ? 30 : 10,
        opacity: isDimmed ? 0.38 : 1,
        background: locked
          ? "linear-gradient(160deg,#C3CBD6,#AAB4C0)"
          : `linear-gradient(160deg,${cluster.accent.from},${cluster.accent.to})`,
        boxShadow: isSelected
          ? `0 20px 44px -8px ${cluster.accent.shadow}`
          : "0 6px 18px rgba(0,0,0,0.08)",
      }}
    >
      {/* soft glow behind the selected orb */}
      {isSelected && (
        <span
          aria-hidden="true"
          className="absolute -z-10 rounded-full"
          style={{
            inset: "-8%",
            background: cluster.accent.to,
            opacity: 0.28,
            filter: "blur(22px)",
            animation: "glow-pulse 2.4s ease-in-out infinite",
          }}
        />
      )}

      {/* ── locked state ── */}
      {locked && (
        <LockIcon className="w-[26%] h-[26%] text-white/85" />
      )}

      {/* ── unselected, unlocked state: faint icon + thin progress ring/border ── */}
      {!locked && !isSelected && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-[4%] rounded-full"
            style={{
              background: `conic-gradient(rgba(255,255,255,0.95) ${cluster.pct}%, rgba(255,255,255,0.28) 0)`,
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
              WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
            }}
          />
          <span className="text-[28cqw] opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-200" aria-hidden="true">
            {cluster.icon}
          </span>
          {mastered && (
            <span className="absolute top-[6%] right-[6%] flex w-[22%] h-[22%] items-center justify-center rounded-full bg-white shadow-sm">
              <CheckIcon className="w-[55%] h-[55%] text-[#3E7A2E]" />
            </span>
          )}
          {/* name tooltip on hover */}
          <span
            className="
              pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap
              rounded-full bg-[#1A202C] dark:bg-white px-3 py-1 text-[12px] font-bold text-white dark:text-[#1A202C]
              opacity-0 scale-90 transition-all duration-150 group-hover:opacity-100 group-hover:scale-100
            "
            style={quicksand}
          >
            {cluster.name} · {cluster.pct}%
          </span>
        </>
      )}

      {/* ── selected state: donut border + icon + name pill + big % ── */}
      {isSelected && <SelectedContent cluster={cluster} />}
    </button>
  );
}

// A fixed 0–100 coordinate system, scaled by the SVG itself to whatever pixel size the
// orb actually renders at — so the ring always hugs the true edge as a clean border,
// never "squeezed" relative to the fill, regardless of viewport or mid-transition size.
function SelectedContent({ cluster }) {
  const STROKE = 7;
  const R = 50 - STROKE / 2 - 1;
  const C = 2 * Math.PI * R;
  const offset = C - (cluster.pct / 100) * C;

  return (
    <div className="relative flex flex-col items-center justify-center gap-[4%] w-full h-full" style={{ animation: "mmm-pop 0.5s 0.35s cubic-bezier(.34,1.4,.64,1) both" }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth={STROKE} />
        <circle
          key={cluster.id}
          cx="50" cy="50" r={R} fill="none" stroke="#fff" strokeWidth={STROKE} strokeLinecap="round"
          style={{
            "--ring-len": C, "--ring-off": offset,
            strokeDasharray: C, strokeDashoffset: C,
            filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.15))",
            animation: "ring-draw 1s 0.5s cubic-bezier(.34,1,.64,1) forwards",
          }}
        />
      </svg>

      <span className="text-[15cqw] drop-shadow-sm" aria-hidden="true">{cluster.icon}</span>
      <span
        className="rounded-full bg-white px-[7%] py-[3%] text-[7cqw] font-black text-[#2D3748] shadow-sm whitespace-nowrap"
        style={nunito}
      >
        {cluster.name}
      </span>
      <span className="text-[11cqw] font-black text-white drop-shadow-sm" style={nunito}>
        {cluster.pct}<span className="text-[6cqw] font-extrabold align-top">%</span>
      </span>
    </div>
  );
}

function LockIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" opacity="0.9" />
      <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="15.3" r="1.6" fill="#8894A0" />
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 12.5 10 17.5 19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
