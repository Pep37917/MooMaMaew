import { createContext, useContext, useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "./AuthContext.jsx";

// Split into two contexts on purpose. The *actions* value is referentially stable
// for the life of the provider, so components that only ever start/advance the
// tour (SettingsPanel_1's "Replay Tour", Dashboard's auto-start effect) never
// re-render when the step changes — they'd otherwise re-render on every single
// step, since both are mounted for the whole session. Only TourOverlay, which
// actually draws the current step, subscribes to the *state* context.
const TourActionsContext = createContext(null);
const TourStateContext = createContext(null);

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

  // next() needs to know whether it's on the last step, but reading `stepIndex`
  // directly would make it a new function every step and defeat the whole split
  // above. Mirroring it into a ref (synced after commit, long before any click
  // can fire) keeps the action callbacks dependency-free and stable.
  const stepIndexRef = useRef(0);
  useEffect(() => { stepIndexRef.current = stepIndex; }, [stepIndex]);

  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  const finish = useCallback(() => {
    setActive(false);
    const u = userRef.current;
    if (u) localStorage.setItem(`mmm_tour_seen_${u.email}`, "1");
  }, []);

  const startTour = useCallback(() => {
    setStepIndex(0);
    setActive(true);
  }, []);

  const next = useCallback(() => {
    if (stepIndexRef.current >= STEPS.length - 1) finish();
    else setStepIndex((i) => i + 1);
  }, [finish]);

  const back = useCallback(() => setStepIndex((i) => Math.max(0, i - 1)), []);

  const actions = useMemo(
    () => ({ startTour, next, back, skip: finish }),
    [startTour, next, back, finish],
  );
  const state = useMemo(
    () => ({ active, stepIndex, steps: STEPS }),
    [active, stepIndex],
  );

  return (
    <TourActionsContext.Provider value={actions}>
      <TourStateContext.Provider value={state}>
        {children}
      </TourStateContext.Provider>
    </TourActionsContext.Provider>
  );
}

// For components that only trigger the tour (never render it) — subscribing to
// this alone means no re-render when the step changes.
export function useTourActions() {
  const ctx = useContext(TourActionsContext);
  if (!ctx) throw new Error("useTourActions must be inside TourProvider");
  return ctx;
}

// Full state + actions, for the overlay that actually draws the current step.
export function useTour() {
  const state = useContext(TourStateContext);
  const actions = useContext(TourActionsContext);
  if (!state || !actions) throw new Error("useTour must be inside TourProvider");
  return { ...state, ...actions };
}
