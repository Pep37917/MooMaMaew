import { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useNavigate, useSearchParams } from "react-router-dom";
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

  // ── User data (placeholder — replace with API fetch) ──────────────
  // e.g. useEffect(() => { fetch("/api/dashboard").then(r => r.json()).then(setData) }, [])
  const [lessons] = useState({
    remaining: 10,
    clusters: [
      { id: "school",  icon: "🎒", name: "School",  pct: 90 },
      { id: "general", icon: "🧩", name: "General", pct: 70 },
      { id: "work",    icon: "📋", name: "Work",    pct: 60 },
    ],
    upcomingWords: [
      { id: "moo",  thai: "หมู",  en: "pig",  dot: "#F48FB1" },
      { id: "ma",   thai: "หมา",  en: "dog",  dot: "#9575CD" },
      { id: "maew", thai: "แมว",  en: "cat",  dot: "#4FC3F7" },
      { id: "nok",  thai: "นก",  en: "bird", dot: "#4DB6AC" },
    ],
  });
  const [reviews, setReviews] = useState({
    remaining: 10,
    streakDays: 69,
    commonMistakes: [
      { id: "kwai",  thai: "ควาย", en: "buffalo",  accuracy: 50 },
      { id: "chang", thai: "ช้าง", en: "elephant", accuracy: 70 },
      { id: "tao",   thai: "เต่า", en: "turtle",   accuracy: 90 },
    ],
  });
  const [altReview, setAltReview] = useState({ remaining: 10, streakDays: 69 });

  const [loginStreak] = useState({
    days: 23,
    bestStreak: 69,
    since: "Jan 1st, 2020",
    weekDays: [
      { label: "Fri", state: "done" },
      { label: "Sat", state: "done" },
      { label: "Sun", state: "done" },
      { label: "Mon", state: "done" },
      { label: "Tue", state: "today" },
    ],
  });

  const [clusterCompletion] = useState({
    completedCount: 2,
    totalCount: 7,
    clusters: [
      { id: "work", name: "Work", icon: "💼", pct: 62, words: [
        { id: "w1", thai: "งาน",           en: "work",     pct: 80 },
        { id: "w2", thai: "บริษัท",        en: "company",  pct: 70 },
        { id: "w3", thai: "เงินเดือน",     en: "salary",   pct: 55 },
        { id: "w4", thai: "ประชุม",        en: "meeting",  pct: 40 },
        { id: "w5", thai: "เพื่อนร่วมงาน", en: "colleague",pct: 65 },
        { id: "w6", thai: "ลาออก",         en: "resign",   pct: 30 },
      ] },
      { id: "school", name: "School", icon: "🎒", pct: 74, words: [
        { id: "s1", thai: "โรงเรียน", en: "school",   pct: 90 },
        { id: "s2", thai: "ครู",       en: "teacher",  pct: 85 },
        { id: "s3", thai: "การบ้าน",   en: "homework", pct: 60 },
        { id: "s4", thai: "สอบ",       en: "exam",     pct: 55 },
        { id: "s5", thai: "ห้องเรียน", en: "classroom",pct: 78 },
        { id: "s6", thai: "เพื่อน",    en: "friend",   pct: 95 },
      ] },
      { id: "food", name: "Food", icon: "🍜", pct: 45, words: [
        { id: "f1", thai: "ข้าว",    en: "rice",     pct: 90 },
        { id: "f2", thai: "น้ำ",     en: "water",    pct: 85 },
        { id: "f3", thai: "อร่อย",   en: "delicious",pct: 50 },
        { id: "f4", thai: "เผ็ด",    en: "spicy",    pct: 20 },
        { id: "f5", thai: "หวาน",    en: "sweet",    pct: 35 },
        { id: "f6", thai: "ร้านอาหาร", en: "restaurant", pct: 15 },
      ] },
    ],
  });

  const [reviewsAccuracy] = useState({ week: 95, month: 88, year: 91, allTime: 89 });

  const [notices] = useState([
    { id: "6.9", version: "6.9", date: "Jan 1st",  items: ["New lesson pipeline", "Improved audio playback"] },
    { id: "6.7", version: "6.7", date: "Dec 20th", items: ["Dark mode polish", "Various bug fixes"] },
    { id: "6.5", version: "6.5", date: "Dec 5th",  items: ["Festival mode added", "New lotus streak animation"] },
  ]);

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

  const [reviewsTotal] = useState({ count: 69420, periodLabel: "year", percentile: 0.1 });

  // ── Navigation handlers — each pushes a real URL via the router ──
  const startLessons     = () => navigate("/reading");
  const finishReading    = (wordIds) => console.log("→ transfer to daily reviews:", wordIds); // placeholder — future: append to reviews queue via API
  const startReview      = () => navigate("/review");
  const startAltReview   = () => navigate("/altreview");
  const goToClustersTab  = () => navigate("/clusters");
  const goToCluster      = (id) => navigate(`/clusters?open=${id}`);
  const startClusterWords = (id) => navigate(`/clusters/${id}`);
  const goToIndexTab     = () => console.log("→ Index tab");
  const goToWord         = (id) => console.log(`→ Index tab, word: ${id}`);
  const startExtraReviews    = () => console.log("→ Extra Reviews (lowest-accuracy words queue)");
  const startSunsettedWords  = () => console.log("→ Sunsetted Words (long-untouched words queue)");
  const goToBlog             = () => console.log("→ Blog page");
  const goToMilestones       = () => navigate("/milestones");

  // Each answered/completed review ticks the matching card's remaining count down by
  // one — state lives here (not in the session components) so it survives navigating
  // back to the dashboard and is ready to sync with a real API later.
  const finishOneReview    = () => setReviews((r) => ({ ...r, remaining: Math.max(0, r.remaining - 1) }));
  const finishOneAltReview = () => setAltReview((a) => ({ ...a, remaining: Math.max(0, a.remaining - 1) }));

  return (
    <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route path="/clusters" element={<ClustersRoute onBack={() => navigate("/")} onOpenCluster={startClusterWords} />} />
      <Route path="/clusters/:clusterId" element={<ClusterWordsPage onBack={() => navigate("/clusters")} />} />
      <Route path="/review" element={<ReviewSession onBack={() => navigate("/")} onReviewedOne={finishOneReview} remaining={reviews.remaining} />} />
      <Route path="/reading" element={<VocabularyReadingSession onBack={() => navigate("/")} onFinish={finishReading} />} />
      <Route path="/altreview" element={<AlternativeReviewSession onBack={() => navigate("/")} onNextReview={finishOneAltReview} remaining={altReview.remaining} />} />
      <Route path="/milestones" element={<MilestonesPage data={milestones} onBack={() => navigate("/")} />} />
      <Route path="/profile" element={
        <ProfilePage
          onBack={() => navigate("/")}
          loginStreak={loginStreak}
          reviewsTotal={reviewsTotal}
          reviewsAccuracy={reviewsAccuracy}
          milestones={milestones}
        />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/" element={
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
                onOpenIndex={goToIndexTab}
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
              <NoticeBoardCard notices={notices} onVisitBlog={goToBlog} />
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
