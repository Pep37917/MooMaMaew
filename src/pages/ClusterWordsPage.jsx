import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import { CLUSTERS } from "../data/clusters.js";
import { DICTIONARY } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Three visual tiers cover four mastery values — sunsetted and mastered share the
// "done" color here (this page is a cluster overview, not the per-word detail badge
// on DictionaryPage, which keeps them visually distinct).
const TIERS = {
  untouched: { label: "Untouched", from: "#C3CBD6", to: "#9AA4B0", glow: "rgba(154,164,176,0.35)" },
  learning:  { label: "Learning",  from: "#7EC8E3", to: "#3E7EC9", glow: "rgba(62,126,201,0.4)" },
  done:      { label: "Sunsetted & Mastered", from: "#F7CE86", to: "#E8853E", glow: "rgba(232,133,62,0.4)" },
};
const tierOf = (mastery) => (mastery === "untouched" || mastery === "learning" ? mastery : "done");

// A gentle 4-step vertical stagger (by index) so the word garden reads as scattered
// growth rather than a grid — deterministic, so it doesn't jump around on re-render.
const STAGGER = [4, 34, 14, 44, 24];

export default function ClusterWordsPage({ clusterId, onBack, onOpenWord = (id) => console.log(`→ dictionary: ${id}`) }) {
  const cluster = CLUSTERS.find((c) => c.id === clusterId);

  if (!cluster) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FBFCF9] dark:bg-[#0A1424]" style={quicksand}>
        <p className="text-[#7A8696] dark:text-[#8AA6C4]">No cluster found for “{clusterId}”.</p>
        <button onClick={onBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>Back</button>
      </div>
    );
  }

  const counts = cluster.words.reduce((acc, w) => {
    const t = tierOf(w.mastery);
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      {/* ── ambient decoration, tinted to this cluster's own accent ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-40 right-0 w-80 h-80 rounded-full blur-3xl opacity-25 dark:opacity-15" style={{ background: cluster.accent.to }} />
        <div className="absolute bottom-10 left-10 w-64 h-64 rounded-full blur-3xl opacity-15 dark:opacity-10" style={{ background: cluster.accent.from }} />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#3A4A30" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 lg:px-12 pt-4 pb-16">
        <DashboardNav />

        <button
          onClick={onBack}
          className="mb-3 flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
          style={quicksand}
        >
          <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
        </button>

        {/* ── title + overall progress ── */}
        <div
          className="relative rounded-[28px] overflow-hidden px-7 py-6 mb-8 transition-colors duration-300"
          style={{ backgroundImage: `linear-gradient(120deg, ${cluster.accent.from}26, ${cluster.accent.to}1A)` }}
        >
          <div className="flex items-center gap-4 flex-wrap mb-4">
            <span
              className="flex items-center justify-center w-16 h-16 rounded-3xl text-[30px] shadow-sm shrink-0"
              style={{ backgroundImage: `linear-gradient(160deg, ${cluster.accent.from}, ${cluster.accent.to})` }}
              aria-hidden="true"
            >
              {cluster.icon}
            </span>
            <div className="min-w-0">
              <h1 className="m-0 text-[34px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                {cluster.name}
              </h1>
              <p className="m-0 text-[15px] text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                {cluster.words.length} word{cluster.words.length === 1 ? "" : "s"} in this cluster
              </p>
            </div>
            <span
              className="ml-auto shrink-0 text-[28px] font-black leading-none"
              style={{ ...nunito, color: cluster.accent.to }}
            >
              {cluster.pct}<span className="text-[15px] font-extrabold opacity-70">%</span>
            </span>
          </div>

          <div className="h-3 rounded-full bg-white/60 dark:bg-white/10 overflow-hidden mb-5">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out"
              style={{ width: `${cluster.pct}%`, backgroundImage: `linear-gradient(to right, ${cluster.accent.from}, ${cluster.accent.to})` }}
            />
          </div>

          {/* ── mastery legend, with real counts ── */}
          <div className="flex flex-wrap items-center gap-2.5">
            {Object.entries(TIERS).map(([key, tier]) => (
              <span
                key={key}
                className="flex items-center gap-2.5 rounded-full bg-white/70 dark:bg-white/5 pl-2 pr-2.5 py-1.5"
              >
                <span
                  className="w-6 h-6 rounded-full shrink-0"
                  style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
                  aria-hidden="true"
                />
                <span className="text-[13.5px] font-bold text-[#3A4658] dark:text-[#D6E2F0]" style={quicksand}>
                  {tier.label}
                </span>
                <span
                  className="flex items-center justify-center min-w-5.5 h-5.5 rounded-full bg-[#1A202C]/8 dark:bg-white/10 px-1.5 text-[12px] font-black text-[#1A202C] dark:text-[#F0F6FC]"
                  style={nunito}
                >
                  {counts[key] || 0}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* ── the word garden — an organic scatter of word bubbles, not a grid ── */}
        {cluster.words.length > 0 ? (
          <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-8 px-2">
            {cluster.words.map((w, i) => (
              <WordBubble key={w.id} word={w} index={i} onOpenWord={onOpenWord} />
            ))}
          </div>
        ) : (
          <div className="rounded-[28px] border-2 border-dashed border-[#D5DAE0] dark:border-[#3A5A7A] px-6 py-16 text-center">
            <p className="m-0 text-[15px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              This cluster hasn&rsquo;t unlocked any words yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function WordBubble({ word, index, onOpenWord }) {
  const tier = TIERS[tierOf(word.mastery)];
  const dictValid = !!DICTIONARY[word.id];

  const size = 84 + (word.pct / 100) * 48; // 84px (untouched) → 132px (mastered)
  const R = size / 2 - 6;
  const C = 2 * Math.PI * R;
  const offset = C - (word.pct / 100) * C;
  const lift = STAGGER[index % STAGGER.length];

  return (
    <div
      className="flex flex-col items-center gap-2"
      style={{ marginTop: lift, animation: "mmm-pop 0.5s cubic-bezier(.34,1.56,.64,1) both", animationDelay: `${0.05 + index * 0.05}s` }}
    >
      <button
        onClick={() => dictValid && onOpenWord(word.id)}
        disabled={!dictValid}
        title={dictValid ? `Open “${word.thai}” in the dictionary` : `No dictionary entry for “${word.thai}” yet`}
        className={`relative flex items-center justify-center rounded-full border-none shrink-0 transition-transform duration-300 ${dictValid ? "cursor-pointer hover:-translate-y-1.5" : "cursor-default"}`}
        style={{
          width: size, height: size,
          backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})`,
          boxShadow: `0 8px 22px ${tier.glow}`,
          animation: "float-soft 5s ease-in-out infinite",
          animationDelay: `${(index % 5) * 0.4}s`,
        }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
          <circle
            cx={size / 2} cy={size / 2} r={R} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"
            style={{
              "--ring-len": C, "--ring-off": offset,
              strokeDasharray: C, strokeDashoffset: C,
              animation: "ring-draw 1s 0.3s cubic-bezier(.34,1,.64,1) forwards",
            }}
          />
        </svg>
        <span
          className="relative px-2 text-center font-black text-white leading-tight"
          style={{ ...nunito, fontSize: Math.max(14, size * 0.17) }}
        >
          {word.thai}
        </span>
      </button>

      <div className="flex flex-col items-center gap-0.5">
        <span className="text-[13px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.en}</span>
        <span className="text-[11px] font-extrabold" style={{ ...nunito, color: tier.to }}>{word.pct}%</span>
      </div>
    </div>
  );
}
