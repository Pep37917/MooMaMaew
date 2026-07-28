import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const TourContext = createContext(null);

// Fixed Dashboard-and-back tour. Step 1 has no target (a centered welcome
// card) — besides being a friendly opener, this buys a beat for React to finish
// rendering the "/" route before step 2 needs its data-tour element to exist,
// which matters for the Settings "Replay Tour" entry (see SettingsPanel_1.jsx),
// since that can be triggered from a different route.
//
// A few steps carry extra behavior flags that TourOverlay.jsx special-cases by id:
// - "clusters-prompt" has forceInteraction:true (hides the Next button — the user
//   must actually click "See All" into /clusters for the tour to advance, watched
//   via useLocation()) and hideBack:false (safe to go back to "streak", still on "/").
// - "clusters-page" and "settings" both set hideBack:true, since stepping back from
//   "settings" into "clusters-page" while no longer on "/clusters" would find no
//   target and immediately bounce forward again — simplest is to not offer that path.
// - "clusters-page" also sets nextLabel, since its Next button does double duty:
//   navigate back to "/" and advance, not just advance.
// - "theme" needs the Settings panel open to spotlight the toggle inside it;
//   TourOverlay opens it on entering this step (see the effect there).
export const STEPS = [
  {
    id: "welcome",
    target: null,
    title: "Welcome to MooMaMaew! \u{1F44B}",
    body: "Quick look around — about a minute, start to finish.",
  },
  {
    id: "lessons",
    target: '[data-tour="lessons"]',
    radius: 20,
    title: "Today's Lessons",
    body: "Start here each day — bite-sized lessons queued up just for you.",
  },
  {
    id: "reviews",
    target: '[data-tour="reviews"]',
    radius: 20,
    title: "Reviews",
    body: "Come back and review words so they actually stick.",
  },
  {
    id: "alt-review",
    target: '[data-tour="alt-review"]',
    radius: 20,
    title: "Alternative Review",
    body: "Prefer writing full sentences? Put your vocabulary to the test here.",
  },
  {
    id: "streak",
    target: '[data-tour="streak"]',
    radius: 20,
    title: "Login Streak",
    body: "Keep it alive — consistency beats cramming.",
  },
  {
    id: "clusters-prompt",
    target: '[data-tour="clusters"]',
    radius: 20,
    title: "Clusters",
    body: "This is where the real work happens. Click “See All” below to open your clusters and continue.",
    forceInteraction: true,
  },
  {
    id: "clusters-page",
    target: '[data-tour="clusters-orbs"]',
    radius: 32,
    title: "Explore Clusters",
    body: "Tap an orb to bring it forward, then continue once it's unlocked to dive into its words.",
    hideBack: true,
    nextLabel: "Back to Dashboard",
  },
  {
    id: "settings",
    target: '[data-tour="settings-fab"]',
    radius: "50%",
    title: "Settings",
    body: "Dark mode, festival mode, and you can replay this tour any time from here.",
    hideBack: true,
  },
  {
    id: "theme",
    target: '[data-tour="theme-toggle"]',
    radius: 16,
    title: "Light & Dark Mode",
    body: "Flip this switch any time to match your vibe — day or night.",
  },
];

export function TourProvider({ children }) {
  const { user } = useAuth();
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const finish = () => {
    setActive(false);
    if (user) localStorage.setItem(`mmm_tour_seen_${user.email}`, "1");
  };

  const startTour = () => {
    setStepIndex(0);
    setActive(true);
  };

  const next = () => {
    if (stepIndex >= STEPS.length - 1) finish();
    else setStepIndex((i) => i + 1);
  };

  const back = () => setStepIndex((i) => Math.max(0, i - 1));

  return (
    <TourContext.Provider value={{ active, stepIndex, steps: STEPS, startTour, next, back, skip: finish }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour must be inside TourProvider");
  return ctx;
}
