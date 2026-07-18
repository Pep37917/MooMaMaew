import { useEffect, useRef, useState } from "react";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import { useUndo } from "../context/UndoContext.jsx";
import { CLUSTERS } from "../data/clusters.js";
import { DICTIONARY, SunsetIcon } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Three visual tiers cover four mastery values — sunsetted and mastered share the
// "Sunsetted" tier here (this page is a cluster overview, not the per-word detail
// badge on DictionaryPage, which keeps them visually distinct). Icons match
// DictionaryPage's own MasteryBadge (🌱 for learning, the same sunset mark for
// sunsetted) — untouched words haven't sprouted anything yet, so no icon.
const TIERS = {
  learning:  { label: "Learning",  from: "#7EC8E3", to: "#3E7EC9", icon: "🌱" },
  sunsetted: { label: "Sunsetted", from: "#F7CE86", to: "#E8853E", icon: "sunset" },
  untouched: { label: "Untouched", from: "#C3CBD6", to: "#9AA4B0", icon: null },
};
const tierOf = (mastery) => (mastery === "learning" || mastery === "untouched" ? mastery : "sunsetted");

// Emoji and the SunsetIcon SVG need different sizing props, so each call site picks
// its own — `emojiSize` is a text-size class, `svgSize` a width/height class.
function TierIcon({ tier, emojiSize, svgSize }) {
  if (tier.icon === "sunset") return <SunsetIcon className={svgSize} />;
  if (tier.icon) return <span className={emojiSize} aria-hidden="true">{tier.icon}</span>;
  return null;
}

// Clusters you can't open from the orb field (no unlock yet) are skipped when paging
// with the arrows too — there's nothing meaningful to show for them.
const openClusters = CLUSTERS.filter((c) => c.status !== "locked");

export default function ClusterWordsPage({ clusterId, onBack, onOpenWord = (id) => console.log(`→ dictionary: ${id}`) }) {
  const [currentId, setCurrentId] = useState(clusterId);
  const cluster = CLUSTERS.find((c) => c.id === currentId);
  const { pushUndo, discardUndo } = useUndo();

  // Several step() calls can stack up before the whole page unmounts (no per-cluster
  // remount here) — drop every still-pending entry on the way out so Cmd+Z can never
  // try to setCurrentId on a dead instance.
  const pendingIdsRef = useRef([]);
  useEffect(() => () => { pendingIdsRef.current.forEach(discardUndo); }, [discardUndo]);

  if (!cluster) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FBFCF9] dark:bg-[#0A1424]" style={quicksand}>
        <p className="text-[#7A8696] dark:text-[#8AA6C4]">No cluster found for “{currentId}”.</p>
        <button onClick={onBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>Back</button>
      </div>
    );
  }

  const step = (dir) => {
    const idx = openClusters.findIndex((c) => c.id === currentId);
    if (idx === -1) return;
    const next = openClusters[(idx + dir + openClusters.length) % openClusters.length];
    const prevId = currentId;
    const id = pushUndo({ label: `Back to ${cluster.name}`, undo: () => setCurrentId(prevId) });
    pendingIdsRef.current.push(id);
    setCurrentId(next.id);
  };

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

function WordBox({ word, onOpenWord }) {
  const tier = TIERS[tierOf(word.mastery)];
  const dictValid = !!DICTIONARY[word.id];

  return (
    <button
      onClick={() => dictValid && onOpenWord(word.id)}
      disabled={!dictValid}
      title={dictValid ? `Open “${word.thai}” in the dictionary — ${word.pct}%` : `No dictionary entry for “${word.thai}” yet — ${word.pct}%`}
      className={`w-32 shrink-0 flex flex-col items-center gap-2.5 rounded-2xl border px-3 py-3.5 text-center transition-transform duration-200 ${dictValid ? "cursor-pointer hover:-translate-y-1" : "cursor-default"}`}
      style={{
        backgroundColor: `${tier.to}1A`,
        borderColor: `${tier.to}44`,
        animation: "mmm-fade 0.3s ease both",
      }}
    >
      <div className="flex items-center justify-between w-full">
        <span
          className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/70 dark:bg-white/10 text-[13px] font-black shrink-0"
          style={{ ...nunito, color: tier.to }}
          aria-hidden="true"
        >
          {word.thai[0]}
        </span>
        {tier.icon && (
          <span
            className="flex items-center justify-center w-7 h-7 rounded-full shrink-0"
            style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
          >
            <TierIcon tier={tier} emojiSize="text-[15px]" svgSize="w-4.5 h-3.5" />
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-0.5">
        <span className="font-black leading-tight text-[17px]" style={{ ...nunito, color: tier.to }}>
          {word.thai}
        </span>
        <span className="text-[12.5px] font-bold text-[#5A6A70] dark:text-[#9FB6C0] truncate w-full" style={quicksand}>
          {word.en}
        </span>
      </div>
    </button>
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
