import { TIERS, tierForPct } from "../../utils/masteryTier.js";
import { SunsetIcon } from "../../pages/DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Single achievement tile — shared by the compact "Ongoing Milestones" dashboard
// card and the full MilestonesPage, so both stay visually identical.
// Colors are driven by the same 5-tier scale used on Clusters/Dictionary (see
// src/utils/masteryTier.js) so a tile's progress stage always reads consistently
// with the rest of the app; a completed tile lands on the "sunset" tier, whose
// dark-on-light textColor pairing (unlike the other tiers' white-on-color) is
// what actually keeps the "Done" badge readable — reused here, not reinvented.
export default function MilestoneTile({ milestone: m, delay = 0 }) {
  const pct = Math.min(100, Math.round((m.current / m.target) * 100));
  const completed = pct >= 100;
  const tier = TIERS[tierForPct(pct)];

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border px-4 py-4 shadow-[0_3px_12px_rgba(0,0,0,0.06)] transition-transform duration-200 hover:-translate-y-1 ${
        completed ? "" : "bg-white dark:bg-[#0F1E35]"
      }`}
      style={{
        animation: "mmm-rise 0.5s ease both",
        animationDelay: `${delay}s`,
        borderColor: `${tier.to}${completed ? "55" : "2E"}`,
        ...(completed && { backgroundColor: `${tier.to}14` }),
      }}
    >
      {completed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-40 dark:opacity-25 blur-xl"
          style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
        />
      )}

      <div className="relative flex items-center gap-3 mb-2.5">
        <span
          className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-full text-[20px] shadow-sm"
          style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})` }}
        >
          {completed && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full"
              style={{ backgroundColor: tier.to, animation: "glow-pulse 2.2s ease-in-out infinite" }}
            />
          )}
          <span className="relative">{m.icon}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[15px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] truncate" style={nunito}>
            {m.title}
          </p>
          <p className="m-0 text-[12.5px] text-[#8A94A0] dark:text-[#9AAAC0] truncate" style={quicksand}>
            {m.subtitle}
          </p>
        </div>
        {completed && (
          <span
            className="relative shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
            style={{ backgroundColor: tier.to, color: tier.textColor }}
          >
            <SunsetIcon className="w-3.5 h-3" />
            Done
          </span>
        )}
      </div>

      {completed ? (
        <div className="relative h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${tier.to}33` }}>
          <div
            className="h-full rounded-full"
            style={{ width: "100%", backgroundImage: `linear-gradient(to right, ${tier.from}, ${tier.to})` }}
          />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] font-bold" style={{ ...quicksand, color: tier.to }}>
              {m.current}/{m.target}
            </span>
            <span className="text-[12px] font-bold" style={{ ...quicksand, color: tier.to }}>
              {pct}%
            </span>
          </div>
          <div className="relative h-2 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden">
            <div
              className="relative h-full rounded-full transition-[width] duration-700 ease-out overflow-hidden"
              style={{ width: `${pct}%`, backgroundImage: `linear-gradient(to right, ${tier.from}, ${tier.to})` }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/70 to-transparent"
                style={{ animation: "bar-shine 1.8s ease-out both", animationDelay: `${0.4 + delay}s` }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
