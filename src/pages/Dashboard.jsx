import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useApi } from "../api/hooks.js";
import LoadState from "../components/LoadState.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useTourActions } from "../context/TourContext.jsx";
import DashboardNav from "../components/dashboard/DashboardNav.jsx";
import LessonPanel from "../components/dashboard/LessonPanel.jsx";
import ReviewPanel from "../components/dashboard/ReviewPanel.jsx";
import LoginStreakCard from "../components/dashboard/LoginStreakCard.jsx";
import ExtraReviewsCard from "../components/dashboard/ExtraReviewsCard.jsx";
import ClusterCompletionBand from "../components/dashboard/ClusterCompletionBand.jsx";
import ReviewsAccuracyCard from "../components/dashboard/ReviewsAccuracyCard.jsx";
import NoticeBoardCard from "../components/dashboard/NoticeBoardCard.jsx";
import Footer from "../components/Footer.jsx";
import ProgressStatsBand from "../components/dashboard/ProgressStatsBand.jsx";
import MilestonesCard from "../components/dashboard/MilestonesCard.jsx";
import ReviewsTotalCard from "../components/dashboard/ReviewsTotalCard.jsx";
// Sub-pages are lazy — each becomes its own JS chunk the browser only downloads
// when the user actually navigates there. Without this, landing on the dashboard
// home also downloaded every session flow (AlternativeReviewSession alone is
// ~900 lines with a full on-screen Thai keyboard) plus the dictionary, profile
// and milestones pages, none of which most visits ever open.
const ClustersPage = lazy(() => import("./ClustersPage.jsx"));
const ClusterWordsPage = lazy(() => import("./ClusterWordsPage.jsx"));
const ReviewSession = lazy(() => import("./ReviewSession.jsx"));
const VocabularyReadingSession = lazy(() => import("./VocabularyReadingSession.jsx"));
const AlternativeReviewSession = lazy(() => import("./AlternativeReviewSession.jsx"));
const MilestonesPage = lazy(() => import("./MilestonesPage.jsx"));
const ProfilePage = lazy(() => import("./ProfilePage.jsx"));

// Each sub-view is now a real route (see the <Routes> below) rather than local
// state, so the browser's own back/forward buttons — and Cmd+Z, once it falls
// through the fine-grained undo stack, see UndoContext.jsx — navigate between
// them for free instead of needing a hand-rolled undo timeline here.
export default function Dashboard() {
  const navigate = useNavigate();
  const { user, modal } = useAuth();
  const { startTour } = useTourActions();

  // Auto-plays the new-user tour exactly once, right after a fresh signup —
  // gated on the auth modal being closed since its "You're in!" success screen
  // (z-index 1000) sits on top of Dashboard for ~1.4s before closing, see
  // AuthModal.jsx. `mmm_tour_pending` is set by AuthContext.signUp() and
  // consumed here; `mmm_tour_seen_<email>` (written by TourContext on
  // finish/skip) makes sure this never re-fires for an account that's seen it.
  useEffect(() => {
    if (modal.open) return;
    const seenKey = `mmm_tour_seen_${user.email}`;
    if (localStorage.getItem("mmm_tour_pending") && !localStorage.getItem(seenKey)) {
      localStorage.removeItem("mmm_tour_pending");
      startTour();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal.open]);

  // ── User data — one request for every card (GET /api/dashboard) ──
  // Re-fetched each time the learner lands back on "/", so counts reflect the
  // lesson or review they just finished.
  const location = useLocation();
  const dash = useApi(() => api.get("/dashboard"), []);
  const { reload: reloadDashboard } = dash;
  const onHome = location.pathname === "/";
  const wasHome = useRef(onHome);
  useEffect(() => {
    if (onHome && !wasHome.current) reloadDashboard();
    wasHome.current = onHome;
  }, [onHome, reloadDashboard]);
  const d = dash.data;

  const lessons = d?.lessons;
  const reviews = d?.reviews;
  const altReview = d?.altReview;
  const loginStreak = d && { ...d.loginStreak, since: d.loginStreak.since ? formatDay(d.loginStreak.since, true) : "Today" };
  const clusterCompletion = d?.clusterCompletion;
  const reviewsAccuracy = d?.reviewsAccuracy;
  const notices = d?.notices.map((n) => ({ ...n, date: formatDay(n.date) }));
  const reviewsTotal = d?.reviewsTotal;

  // NOT SERVED BY THE API YET — nobody has defined how these are calculated
  // (see backend/README.md). Still the prototype's sample values.
  const [progressStats] = useState({
    stats: [
      { id: "understand", icon: "chat",   label: "You can now understand…", pct: 67, caption: "of everyday conversations", from: "#4E9A46", to: "#7BC74D", text: "#3E7A2E" },
      { id: "read",       icon: "book",   label: "You can now read…",       pct: 50, caption: "of words in a book",       from: "#3E7EC9", to: "#5B9FD6", text: "#2E5FA0" },
      { id: "lessons",    icon: "rocket", label: "This is just the start…", pct: 30, caption: "of lessons done with MMM", from: "#D97A2E", to: "#F5A353", text: "#B8601E" },
    ],
  });

  // `items` is only a placeholder sample of the account's real 911 milestones — the
  // compact dashboard card shows just the 3 nearest to completion (see
  // nearestMilestones below); the full list lives on MilestonesPage.
  const [milestones] = useState({
    completedCount: 69,
    totalCount: 911,
    items: [
      { id: "streak7",       icon: "🏅", title: "7 days in",       subtitle: "Log in for 7 days straight",       current: 3,  target: 7 },
      { id: "heart1",        icon: "❤️", title: "Big Heart",        subtitle: "Get 20 likes",                     current: 1,  target: 20 },
      { id: "heart2",        icon: "❤️", title: "Big Heart",        subtitle: "Get 20 likes",                     current: 1,  target: 20 },
      { id: "streak30",      icon: "🔥", title: "30 days in",       subtitle: "Log in for 30 days straight",      current: 23, target: 30 },
      { id: "wordcollector", icon: "📚", title: "Word Collector",   subtitle: "Master 50 words",                  current: 38, target: 50 },
      { id: "speedreviewer", icon: "⚡", title: "Speed Reviewer",   subtitle: "Complete 100 reviews in a week",   current: 64, target: 100 },
      { id: "firstcluster",  icon: "🎯", title: "Cluster Cleared",  subtitle: "Finish your first cluster",        current: 1,  target: 1 },
      { id: "earlybird",     icon: "🌅", title: "Early Bird",       subtitle: "Log in before 7am five times",     current: 5,  target: 5 },
    ],
  });
  const nearestMilestones = [...milestones.items]
    .filter((m) => m.current < m.target)
    .sort((a, b) => b.current / b.target - a.current / a.target)
    .slice(0, 3);

  // ── Navigation handlers — each pushes a real URL via the router ──
  const startLessons     = () => navigate("/reading");
  const finishReading    = () => {}; // VocabularyReadingSession posts /lessons/complete itself
  const startReview      = () => navigate("/review");
  const startAltReview   = () => navigate("/altreview");
  const goToClustersTab  = () => navigate("/clusters");
  const goToCluster      = (id) => navigate(`/clusters?open=${id}`);
  const startClusterWords = (id) => navigate(`/clusters/${id}`);
  const goToIndexTab     = () => console.log("→ Index tab");
  const goToWord         = (id) => console.log(`→ Index tab, word: ${id}`);
  const startExtraReviews    = () => console.log("→ Extra Reviews (lowest-accuracy words queue)");
  const startSunsettedWords  = () => console.log("→ Sunsetted Words (long-untouched words queue)");
  const goToArticles         = () => console.log("→ Articles page");
  const goToMilestones       = () => navigate("/milestones");

  // Remaining counts are the server's — re-read when the learner returns to "/".
  const finishOneReview    = () => {};
  const finishOneAltReview = () => {};

  return (
    <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route path="/clusters" element={<ClustersRoute onBack={() => navigate("/")} onOpenCluster={startClusterWords} />} />
      <Route path="/clusters/:clusterId" element={<ClusterWordsPage onBack={() => navigate("/clusters")} />} />
      <Route path="/review" element={<ReviewSession onBack={() => navigate("/")} onReviewedOne={finishOneReview} />} />
      <Route path="/reading" element={<VocabularyReadingSession onBack={() => navigate("/")} onFinish={finishReading} />} />
      <Route path="/altreview" element={<AlternativeReviewSession onBack={() => navigate("/")} onNextReview={finishOneAltReview} />} />
      <Route path="/milestones" element={<MilestonesPage data={milestones} onBack={() => navigate("/")} />} />
      <Route path="/profile" element={!d ? <LoadState error={dash.error} onRetry={dash.reload} /> :
        <ProfilePage
          onBack={() => navigate("/")}
          loginStreak={loginStreak}
          reviewsTotal={reviewsTotal}
          reviewsAccuracy={reviewsAccuracy}
          milestones={milestones}
          wordsByTier={d.wordsByTier}
        />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/" element={!d ? <LoadState error={dash.error} onRetry={dash.reload} label="Loading your dashboard…" /> :
        <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300"
      style={{ fontFamily: "'Quicksand',sans-serif" }}>

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 lg:px-12 pt-8 pb-14">
        <DashboardNav />

        <div className="flex flex-col gap-5">

          {/* ── Section 1 — today's lessons & reviews ── */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.08s" }}>
              <LessonPanel
                data={lessons}
                onContinue={startLessons}
                onSeeAllClusters={goToClustersTab}
                onOpenCluster={goToCluster}
                onOpenWord={goToWord}
              />
            </div>
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.18s" }}>
              <ReviewPanel
                reviews={reviews}
                altReview={altReview}
                onContinueReview={startReview}
                onContinueAlt={startAltReview}
                onSeeAllIndex={goToIndexTab}
                onOpenWord={goToWord}
              />
            </div>
          </div>

          {/* ── Section 2 — streak & extra practice ── */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.08s" }}>
              <LoginStreakCard data={loginStreak} />
            </div>
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.18s" }}>
              <ExtraReviewsCard onExtraReviews={startExtraReviews} onSunsettedWords={startSunsettedWords} />
            </div>
          </div>

          {/* ── Section 3 — cluster completion ── */}
          <ClusterCompletionBand data={clusterCompletion} onSeeAll={goToClustersTab} onOpenCluster={goToCluster} />

          {/* ── Section 4 — accuracy & notices ── */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.08s" }}>
              <ReviewsAccuracyCard data={reviewsAccuracy} />
            </div>
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.18s" }}>
              <NoticeBoardCard notices={notices} onVisitArticles={goToArticles} />
            </div>
          </div>

          {/* ── Section 5 — headline progress stats ── */}
          <div style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.08s" }}>
            <ProgressStatsBand data={progressStats} />
          </div>

          {/* ── Section 6 — milestones & lifetime reviews ── */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.08s" }}>
              <MilestonesCard data={{ ...milestones, items: nearestMilestones }} onSeeAll={goToMilestones} />
            </div>
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.18s" }}>
              <ReviewsTotalCard data={reviewsTotal} />
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
      } />
    </Routes>
    </Suspense>
  );
}

// "2026-01-01" → "Jan 1st" (or "Jan 1st, 2026"), the format the cards were designed with.
function formatDay(iso, withYear = false) {
  const date = new Date(`${iso}T00:00:00`);
  const n = date.getDate();
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  const month = date.toLocaleString("en-US", { month: "short" });
  return `${month} ${n}${suffix}${withYear ? `, ${date.getFullYear()}` : ""}`;
}

// Shown only for the brief moment a lazily-loaded sub-page's chunk is in flight.
// Deliberately minimal — a spinner that flashes for 100ms reads as jank, so this
// just holds the viewport height and matches the app background.
function RouteFallback() {
  return <div className="min-h-screen bg-[#FBFCF9] dark:bg-[#0A1424]" aria-busy="true" />;
}

// initialSelectedId comes from a `?open=` search param (set by the home page's
// goToCluster) rather than another URL segment, since it's just a preselection
// hint for the orb field — not itself a distinct page to land on directly.
function ClustersRoute({ onBack, onOpenCluster }) {
  const [searchParams] = useSearchParams();
  return (
    <ClustersPage
      onBack={onBack}
      initialSelectedId={searchParams.get("open") || "work"}
      onOpenCluster={onOpenCluster}
    />
  );
}
