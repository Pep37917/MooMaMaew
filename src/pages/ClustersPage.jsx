import { useState } from "react";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import ClusterOrb from "../components/clusters/ClusterOrb.jsx";
import { CLUSTERS } from "../data/clusters.js";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

const STATUS_META = {
  locked:       { label: "Locked",      swatch: "linear-gradient(160deg,#C3CBD6,#AAB4C0)" },
  "in-progress":{ label: "In progress", swatch: "linear-gradient(160deg,#6FA8D6,#3E7EC9)" },
  mastered:     { label: "Mastered",    swatch: "linear-gradient(160deg,#8FD46A,#4E9A46)" },
};

const SELECTED_SIZE = 46;    // % of the field's height, below `lg`
const SELECTED_SIZE_LG = 78; // % of the field's height, at `lg`+
const STARTING_SLOTS = Object.fromEntries(CLUSTERS.map(c => [c.id, { pos: c.pos, posLg: c.posLg }]));

/**
 * Clusters overview — a scatter field of word-cluster orbs.
 * Click an unlocked orb to bring it forward and inspect its progress; the orb
 * that was previously in the spotlight swaps into the new orb's old slot, so
 * it's never left stranded behind the newly-selected one.
 * onOpenCluster(id) — routes to the cluster's word-list page (ClusterWordsPage.jsx).
 */
export default function ClustersPage({ onBack, initialSelectedId = "work", onOpenCluster = (id) => console.log(`→ Open cluster: ${id}`) }) {
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [slots, setSlots] = useState(STARTING_SLOTS);
  const [filter, setFilter] = useState(null);

  const selected = CLUSTERS.find(c => c.id === selectedId);
  const counts = CLUSTERS.reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] || 0) + 1 }), {});

  const handleSelect = (id) => {
    if (id === selectedId) {
      setSelectedId(null);
      return;
    }
    if (selectedId) {
      setSlots(prev => ({ ...prev, [selectedId]: prev[id], [id]: prev[selectedId] }));
    }
    setSelectedId(id);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300"
      style={quicksand}>

      {/* ambient background decoration, consistent with the dashboard */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute bottom-10 right-24 w-56 h-56 rounded-full bg-[#7BC74D]/8 dark:bg-[#7BC74D]/5 blur-2xl" />
        <div className="absolute top-4 left-1/3 w-72 h-72 rounded-full bg-[#5B9FD6]/6 dark:bg-[#5B9FD6]/5 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#3A4A30" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 lg:px-12 pt-4 pb-5 flex flex-col lg:min-h-[calc(100vh-2rem)]">
        <DashboardNav />

        <button
          onClick={onBack}
          className="mb-3 flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
          style={quicksand}
        >
          <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
        </button>

        {/* ── title + legend card ── */}
        <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-r from-[#EAF2E1] to-[#E4EEF2] dark:from-[#152218] dark:to-[#101E2A] px-7 py-4 mb-7 transition-colors duration-300">
          <h1 className="m-0 mb-1 text-[34px] font-black text-[#1F3315] dark:text-[#EFF7E8]" style={nunito}>
            Clusters
          </h1>
          <p className="m-0 mb-3 text-[15px] text-[#4A6A38] dark:text-[#A8BCA0]" style={quicksand}>
            Tap an orb to bring it forward and see how you're doing.
          </p>

          {/* ── legend / status filter, with counts ── */}
          <div className="flex flex-wrap items-center gap-2.5">
            {Object.entries(STATUS_META).map(([key, meta]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFilter(f => (f === key ? null : key))}
                  className={`
                    flex items-center gap-2.5 rounded-full border-none cursor-pointer pl-2 pr-2.5 py-1.5
                    transition-all duration-200
                    ${active ? "bg-white dark:bg-[#0F1E35] shadow-[0_2px_10px_rgba(0,0,0,0.08)]" : "bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10"}
                  `}
                >
                  <span className="w-6 h-6 rounded-full shrink-0" style={{ background: meta.swatch }} aria-hidden="true" />
                  <span className="text-[14px] font-bold text-[#243318] dark:text-[#E4F0D8]" style={quicksand}>
                    {meta.label}
                  </span>
                  <span
                    className="flex items-center justify-center min-w-5.5 h-5.5 rounded-full bg-[#1F3315]/8 dark:bg-white/10 px-1.5 text-[12px] font-black text-[#1F3315] dark:text-[#EFF7E8]"
                    style={nunito}
                  >
                    {counts[key] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── field wrapper: on `lg`+ this grows to fill the leftover vertical space and
             centers the field within it, so the orbs sit in the middle of the screen
             instead of hugging the title — pushing the word preview + CTA down toward
             the bottom, where there used to be a stretch of empty space. ── */}
        <div className="lg:flex-1 lg:flex lg:flex-col lg:justify-center">
          {/* ── scatter field: a square below `lg` (compact hexagon, no overlap on narrow
               screens) that widens into a low band at `lg`+ so the same six orbs spread
               out toward its edges instead of staying bunched in the middle. ── */}
          <div className="relative mx-auto aspect-square lg:aspect-[2.9/1] w-[min(100%,600px)] lg:w-[min(100%,820px)]">
            {/* faint dashed guide ring hinting at the centre "spotlight" spot */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-black/[0.06] dark:border-white/[0.08] aspect-square h-[46%] lg:h-[78%]"
            />

            {CLUSTERS.map(cluster => (
              <ClusterOrb
                key={cluster.id}
                cluster={cluster}
                pos={slots[cluster.id].pos}
                posLg={slots[cluster.id].posLg}
                size={cluster.size}
                sizeLg={cluster.sizeLg}
                isSelected={selectedId === cluster.id}
                isDimmed={filter ? cluster.status !== filter && selectedId !== cluster.id : false}
                selectedSize={SELECTED_SIZE}
                selectedSizeLg={SELECTED_SIZE_LG}
                onSelect={handleSelect}
              />
            ))}
          </div>
        </div>

        {/* ── word preview for the selected cluster — desktop only, uses the space
             that's otherwise empty around the wide `lg` field. ── */}
        {selected && selected.words?.length > 0 && (
          <div className="hidden lg:grid grid-cols-3 gap-4 max-w-[820px] mx-auto mt-4 mb-6" style={{ animation: "mmm-rise 0.4s 0.5s ease both" }}>
            {selected.words.map(w => (
              <div key={w.id} className="rounded-2xl bg-white dark:bg-[#0F1E35] px-4 py-2.5 shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-[16px] font-bold text-[#2D3748] dark:text-[#E8F0F8] truncate" style={quicksand}>{w.thai}</span>
                  <span className="text-[12px] text-[#8A94A0] dark:text-[#7A8CA0] shrink-0" style={quicksand}>{w.en}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{ width: `${w.pct}%`, backgroundImage: `linear-gradient(to right,${selected.accent.from},${selected.accent.to})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── continue/review CTA for the selected, unlocked cluster ── */}
        <div className="flex justify-center mt-2 h-13">
          {selected && selected.status !== "locked" && (
            <button
              onClick={() => onOpenCluster(selected.id)}
              className={`
                inline-flex items-center gap-2 rounded-full border-none cursor-pointer
                px-7 py-3 text-[15px] font-extrabold text-white
                transition-transform duration-200 hover:-translate-y-0.5
                ${selected.pct === 100
                  ? "bg-gradient-to-r from-[#4E9A46] to-[#8FD46A] shadow-[0_8px_24px_rgba(78,154,70,0.4)]"
                  : "bg-[#1A202C] dark:bg-white dark:text-[#1A202C] shadow-[0_8px_24px_rgba(0,0,0,0.18)]"}
              `}
              style={{ ...nunito, animation: "mmm-rise 0.5s 0.7s ease both" }}
            >
              {selected.pct === 100 ? (
                <>Review {selected.name} <span aria-hidden="true">✓</span></>
              ) : (
                <>Continue with {selected.name} <span aria-hidden="true">→</span></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
