import { useState } from "react";
import { useUndo } from "../context/UndoContext.jsx";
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
import ClustersPage from "./ClustersPage.jsx";
import ClusterWordsPage from "./ClusterWordsPage.jsx";
import ReviewSession from "./ReviewSession.jsx";
import VocabularyReadingSession from "./VocabularyReadingSession.jsx";
import AlternativeReviewSession from "./AlternativeReviewSession.jsx";

const VIEW_LABELS = {
  home: "Home", clusters: "Clusters", clusterWords: "Cluster words",
  review: "Review", reading: "Reading", altreview: "Alternative Review",
};

export default function Dashboard() {
  // ── Sub-navigation (placeholder — swap for a router later) ─────────
  const [view, setView] = useState("home");
  const [clusterToOpen, setClusterToOpen] = useState("work");
  const { pushUndo } = useUndo();

  // Every top-level navigation goes through here — including each subpage's own
  // "Back" — so Cmd+Z and the visible Back buttons share one undo timeline and act
  // as a universal "go back" from anywhere.
  const navigateTo = (nextView, nextClusterToOpen = clusterToOpen) => {
    const prevView = view;
    const prevClusterToOpen = clusterToOpen;
    pushUndo({
      label: `Back to ${VIEW_LABELS[prevView]}`,
      undo: () => {
        setView(prevView);
        setClusterToOpen(prevClusterToOpen);
      },
    });
    setClusterToOpen(nextClusterToOpen);
    setView(nextView);
  };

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
  const [reviews] = useState({
    remaining: 10,
    streakDays: 69,
    commonMistakes: [
      { id: "kwai",  thai: "ควาย", en: "buffalo",  accuracy: 50 },
      { id: "chang", thai: "ช้าง", en: "elephant", accuracy: 70 },
      { id: "tao",   thai: "เต่า", en: "turtle",   accuracy: 90 },
    ],
  });
  const [altReview] = useState({ remaining: 10, streakDays: 69 });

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

  const [milestones] = useState({
    completedCount: 69,
    totalCount: 911,
    items: [
      { id: "streak7", icon: "🏅", title: "7 days in",  subtitle: "Log in for 7 days straight", current: 3, target: 7 },
      { id: "heart1",  icon: "❤️", title: "Big Heart",   subtitle: "Get 20 likes",               current: 1, target: 20 },
      { id: "heart2",  icon: "❤️", title: "Big Heart",   subtitle: "Get 20 likes",               current: 1, target: 20 },
    ],
  });

  const [reviewsTotal] = useState({ count: 69420, periodLabel: "year", percentile: 0.1 });

  // ── Navigation handlers (placeholder — wire to router / tabs later) ──
  const startLessons     = () => navigateTo("reading");
  const finishReading    = (wordIds) => console.log("→ transfer to daily reviews:", wordIds); // placeholder — future: append to reviews queue via API
  const startReview      = () => navigateTo("review");
  const startAltReview   = () => navigateTo("altreview");
  const goToClustersTab  = () => navigateTo("clusters");
  const goToCluster      = (id) => navigateTo("clusters", id);
  const startClusterWords = (id) => navigateTo("clusterWords", id);
  const goToIndexTab     = () => console.log("→ Index tab");
  const goToWord         = (id) => console.log(`→ Index tab, word: ${id}`);
  const startExtraReviews    = () => console.log("→ Extra Reviews (lowest-accuracy words queue)");
  const startSunsettedWords  = () => console.log("→ Sunsetted Words (long-untouched words queue)");
  const goToBlog             = () => console.log("→ Blog page");
  const goToMilestones       = () => console.log("→ Milestones / Achievements page");

  if (view === "clusters") {
    return <ClustersPage onBack={() => navigateTo("home")} initialSelectedId={clusterToOpen} onOpenCluster={startClusterWords} />;
  }
  if (view === "clusterWords") {
    return <ClusterWordsPage clusterId={clusterToOpen} onBack={() => navigateTo("clusters")} />;
  }
  if (view === "review") {
    return <ReviewSession onBack={() => navigateTo("home")} />;
  }
  if (view === "reading") {
    return <VocabularyReadingSession onBack={() => navigateTo("home")} onFinish={finishReading} />;
  }
  if (view === "altreview") {
    return <AlternativeReviewSession onBack={() => navigateTo("home")} />;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FBFCF9] dark:bg-[#0A1424] transition-colors duration-300"
      style={{ fontFamily: "'Quicksand',sans-serif" }}>

      {/* ── ambient background decoration ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-36 inset-x-0 h-44 bg-[#8E9C94]/12 dark:bg-white/3" />
        <div className="absolute top-64 left-0 h-52 w-40 rounded-r-[40px] bg-[#A9C68B]/25 dark:bg-[#7BC74D]/6" />
        <div className="absolute top-24 right-0 h-40 w-28 rounded-l-[36px] bg-[#9BB4A6]/20 dark:bg-white/4" />
        <div className="absolute bottom-10 right-24 w-56 h-56 rounded-full bg-[#7BC74D]/8 dark:bg-[#7BC74D]/5 blur-2xl" />
        <div className="absolute top-4 left-1/3 w-72 h-72 rounded-full bg-[#5B9FD6]/6 dark:bg-[#5B9FD6]/5 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.05] dark:opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px", color: "#3A4A30" }}
        />

        {/* floating sparkle dots */}
        {[
          { top: "8%",  left: "58%", size: 7, color: "#7BC74D", delay: "0s" },
          { top: "14%", left: "74%", size: 5, color: "#5B9FD6", delay: "1.2s" },
          { top: "40%", left: "4%",  size: 6, color: "#F5A353", delay: "0.6s" },
          { top: "62%", left: "96%", size: 8, color: "#E07BA8", delay: "1.8s" },
          { top: "88%", left: "40%", size: 5, color: "#7BC74D", delay: "0.9s" },
        ].map((d, i) => (
          <span
            key={i}
            className="absolute rounded-full opacity-40 dark:opacity-25"
            style={{
              top: d.top, left: d.left, width: d.size, height: d.size, background: d.color,
              animation: "float-soft 4.5s ease-in-out infinite", animationDelay: d.delay,
            }}
          />
        ))}
      </div>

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
              <MilestonesCard data={milestones} onSeeAll={goToMilestones} />
            </div>
            <div className="flex flex-col" style={{ animation: "mmm-rise 0.6s ease both", animationDelay: "0.18s" }}>
              <ReviewsTotalCard data={reviewsTotal} />
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
