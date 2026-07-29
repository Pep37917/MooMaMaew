import { useNavigate, useParams } from "react-router-dom";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import { CLUSTERS } from "../data/clusters.js";
import { DICTIONARY, SunsetIcon } from "./DictionaryPage.jsx";
import { TIERS, tierForPct } from "../utils/masteryTier.js";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Emoji and the SunsetIcon SVG need different sizing props, so each call site picks
// its own — `emojiSize` is a text-size class, `svgSize` a width/height class.
function TierIcon({ tier, emojiSize, svgSize }) {
  if (tier.icon === "sunset") return <SunsetIcon className={svgSize} />;
  if (tier.icon) return <span className={emojiSize} aria-hidden="true">{tier.icon}</span>;
  return null;
}

// Clusters you can't open from the orb field (no unlock yet) are skipped when paging
// with the arrows too — there's nothing meaningful to show for them.
const openClusters = CLUSTERS.filter((c) => c.pct > 0);

export default function ClusterWordsPage({ onBack, onOpenWord = (id) => console.log(`→ dictionary: ${id}`) }) {
  const { clusterId: currentId } = useParams();
  const navigate = useNavigate();
  const cluster = CLUSTERS.find((c) => c.id === currentId);

  if (!cluster) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FBFCF9] dark:bg-[#0A1424]" style={quicksand}>
        <p className="text-[#7A8696] dark:text-[#8AA6C4]">No cluster found for “{currentId}”.</p>
        <button onClick={onBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>Back</button>
      </div>
    );
  }

  // Paging is a real navigation now — the browser's own back/forward buttons (and
  // Cmd+Z, once its fine-grained undo stack is empty, see UndoContext.jsx) already
  // step back through visited clusters, so there's no need for a hand-rolled entry.
  const step = (dir) => {
    const idx = openClusters.findIndex((c) => c.id === currentId);
    if (idx === -1) return;
    const next = openClusters[(idx + dir + openClusters.length) % openClusters.length];
    navigate(`/clusters/${next.id}`);
  };

  const counts = cluster.words.reduce((acc, w) => {
    const t = tierForPct(w.pct);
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

        {/* ── title, mastery legend, overall progress ── */}
        <div
          key={cluster.id}
          className="relative rounded-[28px] overflow-hidden px-7 py-6 mb-8 transition-colors duration-300"
          style={{ backgroundImage: `linear-gradient(120deg, ${cluster.accent.from}26, ${cluster.accent.to}1A)`, animation: "mmm-fade 0.3s ease both" }}
        >
          <div className="flex items-center gap-4 flex-wrap mb-3">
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

          {/* ── mastery legend, with real counts — right by the title ── */}
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            {Object.entries(TIERS).map(([key, tier]) => (
              <span
                key={key}
                className="flex items-center gap-2.5 rounded-full bg-white/70 dark:bg-white/5 pl-2 pr-2.5 py-1.5"
              >
                <span
                  className="flex items-center justify-center w-7 h-7 rounded-full shrink-0"
                  style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
                >
                  <TierIcon tier={tier} emojiSize="text-[15px]" svgSize="w-4.5 h-3.5" />
                </span>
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

          <div className="h-3 rounded-full bg-white/60 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out"
              style={{ width: `${cluster.pct}%`, backgroundImage: `linear-gradient(to right, ${cluster.accent.from}, ${cluster.accent.to})` }}
            />
          </div>
        </div>

        {/* ── word list, flanked by prev/next-cluster arrows ── */}
        <div className="flex items-center gap-3 sm:gap-6">
          <ChevronButton direction="prev" onPress={() => step(-1)} clusterName={openClusters[(openClusters.findIndex((c) => c.id === currentId) - 1 + openClusters.length) % openClusters.length]?.name} />

          <div className="flex-1 min-w-0">
            {cluster.words.length > 0 ? (
              <div key={cluster.id} className="flex flex-wrap justify-center gap-4">
                {cluster.words.map((w) => (
                  <WordBox key={w.id} word={w} onOpenWord={onOpenWord} />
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

          <ChevronButton direction="next" onPress={() => step(1)} clusterName={openClusters[(openClusters.findIndex((c) => c.id === currentId) + 1) % openClusters.length]?.name} />
        </div>
      </div>
    </div>
  );
}

// Every tier gets its own soft diagonal gradient wash (using that tier's own
// from/to colors, at low alpha so text stays legible) rather than a flat neutral
// card — the corner badge already carried the tier signal on its own, but a
// background tied to mastery reads at a glance across a whole cluster instead of
// requiring a close look at each badge. Width is intrinsic (bounded, not fixed)
// so a short word like "งาน" doesn't carry the same footprint as "colleague" —
// text is never truncated, it just wraps if a word is long enough to hit the cap.
function WordBox({ word, onOpenWord }) {
  const tierKey = tierForPct(word.pct);
  const tier = TIERS[tierKey];
  const dictValid = !!DICTIONARY[word.id];

  return (
    <div
      title={`${word.pct}%`}
      className={`
        relative w-fit min-w-32 max-w-56 shrink-0 flex flex-col gap-3 rounded-[22px] px-4 py-4 text-left
        shadow-[0_3px_14px_rgba(0,0,0,0.06)] transition-all duration-200
        ${dictValid ? "" : "opacity-55 grayscale-[0.4]"}
      `}
      style={{
        backgroundImage: `linear-gradient(135deg, ${tier.from}30, ${tier.to}16)`,
        border: `1px solid ${tier.to}38`,
        animation: "mmm-fade 0.3s ease both",
      }}
    >
      {/* tier badge — pinned to the top-right corner, popping slightly outside the card */}
      {tier.icon && (
        <span
          className="absolute -top-2.5 -right-2.5 flex items-center justify-center w-9 h-9 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.18)] ring-2 ring-[#FBFCF9] dark:ring-[#0A1424]"
          style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
        >
          <TierIcon tier={tier} emojiSize="text-[17px]" svgSize="w-5 h-4" />
        </span>
      )}

      <div className="flex flex-col gap-0.5">
        <span className="font-black leading-tight text-[17px]" style={{ ...nunito, color: tier.to }}>
          {word.thai}
        </span>
        <span className="text-[12.5px] font-bold text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
          {word.en}
        </span>
      </div>

      {/* redirect button — opens this word's own page in the dictionary */}
      <button
        onClick={() => dictValid && onOpenWord(word.id)}
        disabled={!dictValid}
        title={dictValid ? `Open “${word.thai}” in the dictionary` : `No dictionary entry for “${word.thai}” yet`}
        aria-label={`Open ${word.thai} in the dictionary`}
        className={`self-end flex items-center justify-center w-8 h-8 rounded-full border-none shadow-sm transition-transform duration-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BC74D] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0A1424] ${
          dictValid
            ? "bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] cursor-pointer hover:translate-x-1"
            : "bg-white/50 dark:bg-white/10 text-black/25 dark:text-white/30 cursor-not-allowed"
        }`}
      >
        <ArrowIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

function ChevronButton({ direction, onPress, clusterName }) {
  return (
    <button
      onClick={onPress}
      aria-label={direction === "prev" ? `Previous cluster${clusterName ? `: ${clusterName}` : ""}` : `Next cluster${clusterName ? `: ${clusterName}` : ""}`}
      title={clusterName}
      className="shrink-0 flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-transparent border-none cursor-pointer text-[#8A94A0] dark:text-[#7A8CA0] hover:text-[#1A202C] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-all duration-200"
    >
      <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
        {direction === "prev" ? (
          <path d="M15 5 7 12l8 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M9 5l8 7-8 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </button>
  );
}

// Same right-pointing-arrow-in-circle used for the dictionary-redirect button on
// AlternativeReviewSession.jsx's word tracker — reused here for the same purpose.
function ArrowIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
