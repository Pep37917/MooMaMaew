import { useMemo } from "react";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import MilestoneTile from "../components/dashboard/MilestoneTile.jsx";
import { TIERS } from "../utils/masteryTier.js";
import { SunsetIcon } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Full achievements list — reached via the Ongoing Milestones card's "See All".
 * data: { completedCount, totalCount, items: [{ id, icon, title, subtitle, current, target }] }
 * completedCount/totalCount reflect the account's real lifetime tally; `items` is
 * only a placeholder sample (see Dashboard.jsx) — swap for a paginated API fetch
 * once the backend can list every achievement, not just a handful.
 */
export default function MilestonesPage({ data, onBack }) {
  // Memoized against the eventual real list — the docstring above notes `items`
  // is meant to become a paginated fetch of the account's full achievement set,
  // at which point re-filtering and re-sorting it on every render would matter.
  const [completed, inProgress] = useMemo(() => [
    data.items.filter((m) => m.current >= m.target),
    [...data.items]
      .filter((m) => m.current < m.target)
      .sort((a, b) => b.current / b.target - a.current / a.target),
  ], [data.items]);
  const overallPct = Math.min(100, Math.round((data.completedCount / data.totalCount) * 100));

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FCF1DC] dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      {/* ── ambient decoration, amber-tinted to match the dashboard card ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-40 right-0 w-80 h-80 rounded-full blur-3xl opacity-25 dark:opacity-15 bg-[#F5C878]" />
        <div className="absolute bottom-10 left-10 w-64 h-64 rounded-full blur-3xl opacity-15 dark:opacity-10 bg-[#F5A353]" />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#8A6A38" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 lg:px-12 pt-4 pb-16">
        <DashboardNav />

        <button
          onClick={onBack}
          className="mb-3 flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#8A6A38] dark:text-[#C9B488] hover:text-[#5A3E10] dark:hover:text-[#F5E6C4] transition-colors"
          style={quicksand}
        >
          <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
        </button>

        {/* ── title, overall progress ── */}
        <div
          className="relative rounded-[28px] overflow-hidden px-7 py-6 mb-9 bg-gradient-to-r from-[#F5D9A6] to-[#FBEACB] dark:from-[#33280F] dark:to-[#2A210D] transition-colors duration-300"
          style={{ animation: "mmm-fade 0.3s ease both" }}
        >
          <div className="flex items-center gap-4 flex-wrap mb-3">
            <span
              className="flex items-center justify-center w-16 h-16 rounded-3xl text-[30px] shadow-sm shrink-0"
              style={{ backgroundImage: "linear-gradient(160deg,#F5D9A6,#F5A353)" }}
              aria-hidden="true"
            >
              🏆
            </span>
            <div className="min-w-0">
              <h1 className="m-0 text-[34px] font-black text-[#5A3E10] dark:text-[#F5E6C4]" style={nunito}>
                Ongoing Milestones
              </h1>
              <p className="m-0 text-[15px] text-[#8A6A38] dark:text-[#C9B488]" style={quicksand}>
                You&rsquo;re close — a few more pushes and these are yours!
              </p>
            </div>
            <span className="ml-auto shrink-0 text-[28px] font-black leading-none" style={{ ...nunito, color: "#B8791E" }}>
              {data.completedCount}<span className="text-[15px] font-extrabold opacity-70">/{data.totalCount}</span>
            </span>
          </div>

          <div className="h-3 rounded-full bg-white/60 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out"
              style={{ width: `${overallPct}%`, backgroundImage: "linear-gradient(to right,#E2941E,#F5C878)" }}
            />
          </div>
        </div>

        {/* ── in progress ── */}
        {inProgress.length > 0 && (
          <div className="mb-9">
            <h2 className="m-0 mb-4 text-[19px] font-black italic text-[#5A3E10] dark:text-[#F5E6C4]" style={nunito}>
              In Progress
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {inProgress.map((m, i) => (
                <MilestoneTile key={m.id} milestone={m} delay={i * 0.06} />
              ))}
            </div>
          </div>
        )}

        {/* ── completed — tinted with the sunset tier to flag "done" via color + icon, not color alone ── */}
        {completed.length > 0 && (
          <div
            className="rounded-[28px] p-6 lg:p-7"
            style={{ backgroundColor: `${TIERS.sunset.to}12`, border: `1px solid ${TIERS.sunset.to}33` }}
          >
            <h2 className="m-0 mb-4 flex items-center gap-2 text-[19px] font-black italic text-[#5A3E10] dark:text-[#F5E6C4]" style={nunito}>
              <SunsetIcon className="w-5 h-4" />
              Completed
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {completed.map((m, i) => (
                <MilestoneTile key={m.id} milestone={m} delay={i * 0.06} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
