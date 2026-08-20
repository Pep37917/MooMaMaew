import { useState, useEffect, useRef } from "react";

/**
 * Visibility tracking for the big animated SVG scenes (MountainScene/RiverScene).
 *
 * Differs from useInView (which fires once then disconnects, for entrance fades)
 * in two ways it needs for perf work:
 *  - `mounted` latches true slightly BEFORE the scene scrolls into view, so a
 *    below-the-fold scene isn't built into the DOM at page load at all — these
 *    scenes are several hundred SVG nodes each.
 *  - `visible` keeps updating both ways, so a scene that's scrolled off-screen
 *    can have its animations paused instead of burning frames unwatched.
 *
 * rootMargin gives the scene a head start so it's already painted by the time it
 * actually reaches the viewport, avoiding a visible pop-in.
 */
export function useSceneVisibility(rootMargin = "200px") {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // No IntersectionObserver (very old browsers, some test envs) — degrade to
    // the old always-on behavior rather than never showing the scene.
    if (typeof IntersectionObserver === "undefined") {
      setMounted(true);
      setVisible(true);
      return;
    }

    let reported = false;
    const obs = new IntersectionObserver(
      ([e]) => {
        reported = true;
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setMounted(true);
      },
      { rootMargin },
    );
    obs.observe(el);

    // Fail-safe. A real browser delivers the first entry within a frame of
    // observe(), so this timer is dead code there. But if the rendering
    // lifecycle that drives IntersectionObserver delivery never runs (headless
    // shells and some embedded webviews don't run it — verified in one such
    // environment where neither IO nor requestAnimationFrame ever fired), the
    // scene would stay unmounted and permanently paused. Degrading to the old
    // always-on behavior makes the worst case merely "no optimization" rather
    // than "the background never appears".
    const failSafe = setTimeout(() => {
      if (reported) return;
      setMounted(true);
      setVisible(true);
    }, 1000);

    return () => { clearTimeout(failSafe); obs.disconnect(); };
  }, [rootMargin]);

  return [ref, mounted, visible];
}
