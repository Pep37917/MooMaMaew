import { useState } from "react";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import ClusterOrb from "../components/clusters/ClusterOrb.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

const STATUS_META = {
  locked:       { label: "Locked",      swatch: "linear-gradient(160deg,#C3CBD6,#AAB4C0)" },
  "in-progress":{ label: "In progress", swatch: "linear-gradient(160deg,#6FA8D6,#3E7EC9)" },
  mastered:     { label: "Mastered",    swatch: "linear-gradient(160deg,#8FD46A,#4E9A46)" },
};

// ── placeholder data (replace with API fetch) ──
// e.g. useEffect(() => { fetch("/api/clusters").then(r => r.json()).then(setClusters) }, [])
// pos/size are all in % of the field container. Below `lg` the field is a square and the
// six slots sit on a tight hexagon (so nothing overlaps on narrow screens); at `lg`+ the
// field widens into a low band and posLg/sizeLg spread the same six slots out toward its
// edges, so orbs aren't left bunched up in the middle of a wide screen. Size is always a
// % of the field's *height* (with aspect-ratio locking width = height), so orbs stay
// perfectly circular even though the field itself isn't square at `lg`.
const CLUSTERS = [
  { id: "work",    name: "Work",    icon: "💼", status: "in-progress", pct: 95,
    accent: { from: "#E8607E", to: "#C43E5E", shadow: "rgba(196,62,94,0.45)" },
    pos: { top: "10%", left: "50%" }, size: 29,
    posLg: { top: "25%", left: "24%" }, sizeLg: 34 },
  { id: "school",  name: "School",  icon: "🎒", status: "mastered", pct: 100,
    accent: { from: "#8FD46A", to: "#4E9A46", shadow: "rgba(78,154,70,0.4)" },
    pos: { top: "30%", left: "88%" }, size: 27,
    posLg: { top: "50%", left: "4%" }, sizeLg: 32 },
  { id: "general", name: "General", icon: "🧩", status: "in-progress", pct: 74,
    accent: { from: "#B39DDB", to: "#7E57C2", shadow: "rgba(126,87,194,0.4)" },
    pos: { top: "70%", left: "88%" }, size: 23,
    posLg: { top: "25%", left: "76%" }, sizeLg: 28 },
  { id: "food",    name: "Food",    icon: "🍜", status: "locked", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "90%", left: "50%" }, size: 24,
    posLg: { top: "50%", left: "96%" }, sizeLg: 30 },
  { id: "travel",  name: "Travel",  icon: "✈️", status: "in-progress", pct: 45,
    accent: { from: "#6FD6D0", to: "#2E9E97", shadow: "rgba(46,158,151,0.4)" },
    pos: { top: "70%", left: "12%" }, size: 30,
    posLg: { top: "75%", left: "76%" }, sizeLg: 37 },
  { id: "family",  name: "Family",  icon: "👨‍👩‍👧", status: "locked", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "30%", left: "12%" }, size: 24,
    posLg: { top: "75%", left: "24%" }, sizeLg: 30 },
];

const SELECTED_SIZE = 47;    // % of the field's height, below `lg`
const SELECTED_SIZE_LG = 58; // % of the field's height, at `lg`+
const STARTING_SLOTS = Object.fromEntries(CLUSTERS.map(c => [c.id, { pos: c.pos, posLg: c.posLg }]));

/**
 * Clusters overview — a scatter field of word-cluster orbs.
 * Click an unlocked orb to bring it forward and inspect its progress; the orb
 * that was previously in the spotlight swaps into the new orb's old slot, so
 * it's never left stranded behind the newly-selected one.
 * onOpenCluster(id) — placeholder, will route to the cluster's detail page later.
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

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 lg:px-12 pt-6 pb-8">
        <DashboardNav />

        <button
          onClick={onBack}
          className="mb-3 flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
          style={quicksand}
        >
          <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
        </button>

        {/* ── title + legend card ── */}
        <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-r from-[#EAF2E1] to-[#E4EEF2] dark:from-[#152218] dark:to-[#101E2A] px-7 py-5 mb-5 transition-colors duration-300">
          <h1 className="m-0 mb-1 text-[34px] font-black text-[#1F3315] dark:text-[#EFF7E8]" style={nunito}>
            Clusters
          </h1>
          <p className="m-0 mb-4 text-[15px] text-[#4A6A38] dark:text-[#A8BCA0]" style={quicksand}>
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

        {/* ── scatter field: a square below `lg` (compact hexagon, no overlap on narrow
             screens) that widens into a low band at `lg`+ so the same six orbs spread
             out toward its edges instead of staying bunched in the middle. Height-capped
             so the whole page still fits without scrolling on short "fullscreen" windows. ── */}
        <div className="relative mx-auto aspect-square lg:aspect-[2.6/1] w-[min(100%,600px)] lg:w-[min(100%,820px)]">
          {/* faint dashed guide ring hinting at the centre "spotlight" spot */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-black/[0.06] dark:border-white/[0.08] aspect-square h-[47%] lg:h-[58%]"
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

        {/* ── continue/review CTA for the selected, unlocked cluster ── */}
        <div className="flex justify-center mt-4 h-13">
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
