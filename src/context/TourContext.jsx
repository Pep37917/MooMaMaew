import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const TourContext = createContext(null);

// Fixed, quick 5-stop Dashboard tour. Step 1 has no target (a centered welcome
// card) — besides being a friendly opener, this buys a beat for React to finish
// rendering the "/" route before step 2 needs its data-tour element to exist,
// which matters for the Settings "Replay Tour" entry (see SettingsPanel_1.jsx),
// since that can be triggered from a different route.
export const STEPS = [
  {
    id: "welcome",
    target: null,
    title: "Welcome to MooMaMaew! \u{1F44B}",
    body: "Quick look around — five stops, about 30 seconds.",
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
    id: "streak",
    target: '[data-tour="streak"]',
    radius: 20,
    title: "Login Streak",
    body: "Keep it alive — consistency beats cramming.",
  },
  {
    id: "settings",
    target: '[data-tour="settings-fab"]',
    radius: "50%",
    title: "Settings",
    body: "Dark mode, festival mode, and you can replay this tour any time from here.",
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
