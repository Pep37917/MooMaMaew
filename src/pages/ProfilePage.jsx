import { useState, useMemo } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import MilestoneTile from "../components/dashboard/MilestoneTile.jsx";
import { CLUSTERS } from "../data/clusters.js";
import { TIERS, tierForPct } from "../utils/masteryTier.js";
import { SunsetIcon } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Expertise level, bucketed off how many words the learner has carried all the way to
// the Sunset tier (100% mastery — see utils/masteryTier.js). `min` is a word count.
// NOTE: these thresholds are scaled to the 27-word placeholder vocabulary so every tier
// is reachable in the prototype — retune them against real vocabulary size before launch.
const LEVELS = [
  { id: "beginner",     label: "Beginner",     min: 0,  icon: "🌱" },
  { id: "intermediate", label: "Intermediate", min: 5,  icon: "🌿" },
  { id: "advanced",     label: "Advanced",     min: 15, icon: "🌟" },
];
const levelForSunsetCount = (n) => [...LEVELS].reverse().find((l) => n >= l.min);

const DEFAULT_BIO = "No bio yet — tap edit to introduce yourself!";

/**
 * Profile page — reached from the DashboardNav avatar dropdown.
 * loginStreak: { days, bestStreak, since, weekDays }
 * reviewsTotal: { count, periodLabel, percentile }
 * reviewsAccuracy: { week, month, year, allTime }
 * milestones: { completedCount, totalCount, items: [{id, icon, title, subtitle, current, target}] }
 */
export default function ProfilePage({ onBack, loginStreak, reviewsTotal, reviewsAccuracy, milestones }) {
  const { user } = useAuth();
  const [bio, setBio] = useState(""); // empty = no bio yet; DEFAULT_BIO is a display-only fallback
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(bio);

  // Derived from CLUSTERS, which never changes at runtime — but this component
  // re-renders on every keystroke while editing the bio, and without useMemo
  // each of those keystrokes re-flattened and re-scanned every word in every
  // cluster. Cheap against today's placeholder data; the memo is what stops it
  // growing into per-keystroke lag once real vocabulary data lands.
  const { wordsMastered, clustersMastered, level } = useMemo(() => {
    const allWords = CLUSTERS.flatMap((c) => c.words);
    const sunsetWords = allWords.filter((w) => tierForPct(w.pct) === "sunset").length;
    return {
      wordsMastered: sunsetWords,
      clustersMastered: CLUSTERS.filter((c) => tierForPct(c.pct) === "sunset").length,
      level: levelForSunsetCount(sunsetWords),
    };
  }, []);

  const earnedAchievements = useMemo(
    () => milestones.items.filter((m) => m.current >= m.target),
    [milestones.items],
  );

  const startEdit = () => { setDraft(bio); setEditing(true); };
  const saveEdit = () => { setBio(draft.trim()); setEditing(false); };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      {/* ── ambient decoration, violet-tinted — a color this page doesn't share with
           any other dashboard destination, so it reads as its own place ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-40 right-0 w-80 h-80 rounded-full blur-3xl opacity-25 dark:opacity-15 bg-[#B39DDB]" />
        <div className="absolute bottom-10 left-10 w-64 h-64 rounded-full blur-3xl opacity-15 dark:opacity-10 bg-[#7E57C2]" />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#4A3A6A" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1100px] px-6 lg:px-12 pt-4 pb-16">
        <DashboardNav />

        <button
          onClick={onBack}
          className="mb-3 flex items-center gap-1 bg-transparent border-none cursor-pointer text-[15px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#5B3FA0] dark:hover:text-[#C9B8EC] transition-colors"
          style={quicksand}
        >
          <span aria-hidden="true" className="text-[18px] leading-none">‹</span> Back
        </button>

        {/* ── hero: avatar, name, level, bio ── */}
        <div
          className="relative rounded-[28px] overflow-hidden px-7 py-7 mb-8 bg-gradient-to-r from-[#E4DBF5] to-[#F0E8FB] dark:from-[#241832] dark:to-[#1C1428] transition-colors duration-300"
          style={{ animation: "mmm-fade 0.3s ease both" }}
        >
          <div className="flex items-start gap-5 flex-wrap sm:flex-nowrap">
            <div
              className="flex items-center justify-center w-24 h-24 shrink-0 rounded-full text-white text-[40px] font-black shadow-[0_8px_24px_rgba(126,87,194,0.4)] bg-linear-to-br from-[#B39DDB] to-[#7E57C2]"
              style={nunito}
              aria-hidden="true"
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="m-0 text-[30px] font-black text-[#2E1F49] dark:text-[#F0E8FB]" style={nunito}>
                  {user?.name || "Learner"}
                </h1>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-white/10 px-3 py-1 text-[13px] font-extrabold text-[#5B3FA0] dark:text-[#C9B8EC]"
                  style={nunito}
                  title={`${wordsMastered} word${wordsMastered === 1 ? "" : "s"} at Sunset mastery`}
                >
                  <span aria-hidden="true">{level.icon}</span> {level.label}
                </span>
              </div>
              <p className="m-0 mb-3 text-[14px] text-[#5A4A78] dark:text-[#B0A0D0]" style={quicksand}>
                {user?.email}
              </p>

              <div className="flex items-center gap-2.5 flex-wrap mb-4">
                <InfoChip label="Member since" value={loginStreak.since} />
                <InfoChip label="Current streak" value={`${loginStreak.days} days`} />
              </div>

              {/* ── bio ── */}
              {!editing ? (
                <div className="flex items-start gap-2.5">
                  <p className="m-0 flex-1 text-[15px] leading-relaxed text-[#3E2E5C] dark:text-[#D8CCEE]" style={quicksand}>
                    {bio || DEFAULT_BIO}
                  </p>
                  <button
                    onClick={startEdit}
                    className="shrink-0 bg-transparent border-none cursor-pointer text-[13px] font-bold text-[#5B3FA0] dark:text-[#C9B8EC] hover:opacity-70 transition-opacity"
                    style={quicksand}
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <div className="max-w-[560px]">
                  <textarea
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={3}
                    maxLength={160}
                    placeholder="Tell other learners a bit about yourself…"
                    className="w-full resize-none rounded-2xl border-2 border-[#D8CCEE] dark:border-[#3A2C58] bg-white/80 dark:bg-[#150E22] outline-none focus:border-[#7E57C2] transition-colors px-4 py-3 text-[14px] text-[#3E2E5C] dark:text-[#D8CCEE] placeholder:text-[#A594C4] dark:placeholder:text-[#6A5A8A]"
                    style={quicksand}
                  />
                  <div className="mt-2 flex items-center gap-2.5">
                    <button
                      onClick={saveEdit}
                      className="rounded-full border-none cursor-pointer bg-[#7E57C2] px-5 py-2 text-[13px] font-extrabold text-white hover:bg-[#6B46B0] transition-colors"
                      style={nunito}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="rounded-full border-none cursor-pointer bg-transparent px-3 py-2 text-[13px] font-bold text-[#5A4A78] dark:text-[#B0A0D0] hover:opacity-70 transition-opacity"
                      style={quicksand}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── stats grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-9">
          <StatTile icon="📚" label="Words Mastered" value={wordsMastered} accent="#4E9A46" />
          <StatTile icon="🧩" label="Clusters Mastered" value={`${clustersMastered}/${CLUSTERS.length}`} accent="#7E57C2" />
          <StatTile icon="🔥" label="Current Streak" value={`${loginStreak.days}d`} accent="#E2941E" />
          <StatTile icon="🏆" label="Best Streak" value={`${loginStreak.bestStreak}d`} accent="#C43E2E" />
          <StatTile icon="✅" label="Total Reviews" value={reviewsTotal.count.toLocaleString()} accent="#2F9BBB" />
          <StatTile icon="🎯" label="Accuracy (All Time)" value={`${reviewsAccuracy.allTime}%`} accent="#4E9A46" />
        </div>

        {/* ── achievement showcase ── */}
        <div className="mb-9">
          <div className="flex items-baseline gap-2.5 mb-4">
            <h2 className="m-0 text-[21px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              Achievement Showcase
            </h2>
            <span className="text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              {milestones.completedCount.toLocaleString()} of {milestones.totalCount.toLocaleString()} earned overall
            </span>
          </div>
          {earnedAchievements.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {earnedAchievements.map((m, i) => (
                <MilestoneTile key={m.id} milestone={m} delay={i * 0.08} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-[#D5DAE0] dark:border-[#3A5A7A] px-6 py-8 text-center">
              <p className="m-0 text-[14px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                No achievements earned yet — keep going!
              </p>
            </div>
          )}
        </div>

        {/* ── cluster mastery breakdown ── */}
        <div>
          <h2 className="m-0 mb-4 text-[21px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
            Cluster Mastery
          </h2>
          <div className="flex flex-col gap-2.5">
            {CLUSTERS.map((cluster) => (
              <ClusterMasteryRow key={cluster.id} cluster={cluster} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoChip({ label, value }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 dark:bg-white/5 px-3 py-1.5 text-[12.5px] font-bold text-[#5A4A78] dark:text-[#B0A0D0]" style={quicksand}>
      <span className="opacity-70">{label}:</span> {value}
    </span>
  );
}

function StatTile({ icon, label, value, accent }) {
  return (
    <div
      className="rounded-2xl bg-white dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-4 shadow-[0_3px_12px_rgba(0,0,0,0.05)]"
      style={{ animation: "mmm-rise 0.4s ease both" }}
    >
      <div className="flex items-center gap-2 mb-2.5">
        <span
          className="flex items-center justify-center w-9 h-9 rounded-xl text-[17px] shrink-0"
          style={{ background: `${accent}22`, color: accent }}
          aria-hidden="true"
        >
          {icon}
        </span>
        <span className="text-[12.5px] font-bold text-[#7A8696] dark:text-[#8AA6C4] leading-tight" style={quicksand}>
          {label}
        </span>
      </div>
      <p className="m-0 text-[26px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
        {value}
      </p>
    </div>
  );
}

function ClusterMasteryRow({ cluster }) {
  const tier = TIERS[tierForPct(cluster.pct)];
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-4 py-3">
      <span
        className="flex items-center justify-center w-10 h-10 rounded-xl text-[18px] shrink-0"
        style={{ backgroundImage: `linear-gradient(160deg, ${cluster.accent.from}, ${cluster.accent.to})` }}
        aria-hidden="true"
      >
        {cluster.icon}
      </span>
      <span className="flex-1 min-w-0 font-bold text-[15px] text-[#2D3748] dark:text-[#E8F0F8] truncate" style={quicksand}>
        {cluster.name}
      </span>
      <div className="hidden sm:block w-28 h-1.5 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden shrink-0">
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: `${cluster.pct}%`, backgroundImage: `linear-gradient(to right, ${cluster.accent.from}, ${cluster.accent.to})` }}
        />
      </div>
      <span className="shrink-0 text-[13px] font-bold text-[#8A94A0] dark:text-[#7A8CA0] w-9 text-right" style={quicksand}>
        {cluster.pct}%
      </span>
      <span
        className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold"
        style={{ backgroundImage: `linear-gradient(160deg, ${tier.from}, ${tier.to})`, color: tier.textColor }}
      >
        {tier.icon === "sunset" ? <SunsetIcon className="w-3.5 h-3" /> : <span aria-hidden="true">{tier.icon}</span>}
        {tier.label}
      </span>
    </div>
  );
}
