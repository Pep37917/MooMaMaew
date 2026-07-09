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
const CLUSTERS = [
  { id: "work",    name: "Work",    icon: "💼", status: "in-progress", pct: 95,
    accent: { from: "#E8607E", to: "#C43E5E", shadow: "rgba(196,62,94,0.45)" },
    pos: { top: "46%", left: "46%", size: 150 } },
  { id: "school",  name: "School",  icon: "🎒", status: "mastered", pct: 100,
    accent: { from: "#8FD46A", to: "#4E9A46", shadow: "rgba(78,154,70,0.4)" },
    pos: { top: "16%", left: "24%", size: 128 } },
  { id: "general", name: "General", icon: "🧩", status: "in-progress", pct: 74,
    accent: { from: "#B39DDB", to: "#7E57C2", shadow: "rgba(126,87,194,0.4)" },
    pos: { top: "10%", left: "60%", size: 110 } },
  { id: "food",    name: "Food",    icon: "🍜", status: "locked", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "22%", left: "84%", size: 118 } },
  { id: "travel",  name: "Travel",  icon: "✈️", status: "in-progress", pct: 45,
    accent: { from: "#6FD6D0", to: "#2E9E97", shadow: "rgba(46,158,151,0.4)" },
    pos: { top: "76%", left: "68%", size: 140 } },
  { id: "family",  name: "Family",  icon: "👨‍👩‍👧", status: "locked", pct: 0,
    accent: { from: "#C3CBD6", to: "#AAB4C0", shadow: "rgba(0,0,0,0.2)" },
    pos: { top: "78%", left: "22%", size: 112 } },
];

/**
 * Clusters overview — a scatter field of word-cluster orbs.
 * Click an unlocked orb to bring it forward and inspect its progress.
 * onOpenCluster(id) — placeholder, will route to the cluster's detail page later.
 */
export default function ClustersPage({ onBack, initialSelectedId = "work", onOpenCluster = (id) => console.log(`→ Open cluster: ${id}`) }) {
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [filter, setFilter] = useState(null);

  const selected = CLUSTERS.find(c => c.id === selectedId);

  const handleSelect = (id) => setSelectedId(cur => (cur === id ? null : id));

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300"
      style={quicksand}>

      {/* ambient background decoration, consistent with the dashboard */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-36 inset-x-0 h-44 bg-[#8E9C94]/12 dark:bg-white/3" />
        <div className="absolute bottom-10 right-24 w-56 h-56 rounded-full bg-[#7BC74D]/8 dark:bg-[#7BC74D]/5 blur-2xl" />
        <div className="absolute top-4 left-1/3 w-72 h-72 rounded-full bg-[#5B9FD6]/6 dark:bg-[#5B9FD6]/5 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#3A4A30" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 lg:px-12 pt-8 pb-14">
        <DashboardNav />

        <div className="flex items-center gap-3 mb-1">
          <button
            onClick={onBack}
            className="flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
            style={quicksand}
          >
            <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
          </button>
        </div>

        <h1 className="m-0 mb-1 text-[38px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
          Clusters
        </h1>
        <p className="m-0 mb-5 text-[15px] text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>
          Tap an orb to bring it forward and see how you're doing.
        </p>

        {/* ── legend / status filter ── */}
        <div className="flex flex-wrap items-center gap-2.5 pb-5 mb-2 border-b border-[#E8ECF0] dark:border-[#1E3050]">
          {Object.entries(STATUS_META).map(([key, meta]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                onClick={() => setFilter(f => (f === key ? null : key))}
                className={`
                  flex items-center gap-2 rounded-full border-none cursor-pointer pl-2 pr-4 py-1.5
                  transition-all duration-200
                  ${active ? "bg-[#E2E6EC] dark:bg-[#1C2E48] shadow-inner" : "bg-transparent hover:bg-[#F0F3F6] dark:hover:bg-white/5"}
                `}
              >
                <span className="w-6 h-6 rounded-full shrink-0" style={{ background: meta.swatch }} aria-hidden="true" />
                <span className="text-[14px] font-bold text-[#3A4658] dark:text-[#D6E2F0]" style={quicksand}>
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── scatter field ── */}
        <div className="relative h-[440px] sm:h-[560px] mt-4">
          {CLUSTERS.map(cluster => (
            <ClusterOrb
              key={cluster.id}
              cluster={cluster}
              pos={cluster.pos}
              isSelected={selectedId === cluster.id}
              isDimmed={filter ? cluster.status !== filter && selectedId !== cluster.id : false}
              selectedSize={230}
              onSelect={handleSelect}
            />
          ))}
        </div>

        {/* ── continue CTA for the selected, unlocked cluster ── */}
        {selected && selected.status !== "locked" && (
          <div className="flex justify-center -mt-2 sm:mt-2" style={{ animation: "mmm-rise 0.5s 0.7s ease both" }}>
            <button
              onClick={() => onOpenCluster(selected.id)}
              className="
                inline-flex items-center gap-2 rounded-full border-none cursor-pointer
                bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C]
                px-7 py-3 text-[15px] font-extrabold
                shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200
                hover:-translate-y-0.5
              "
              style={nunito}
            >
              Continue with {selected.name} <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
