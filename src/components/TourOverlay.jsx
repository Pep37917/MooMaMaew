import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTour } from "../context/TourContext.jsx";
import { useTheme } from "../ThemeContext_1.jsx";

// A single SVG mask cuts a properly rounded (or circular, for radius:"50%") hole
// in the dimming layer, so the cutout's corners always match the highlight ring's
// exactly — no matter the target's shape, unlike the four-rectangular-band approach
// this replaced, which left a sharp, mismatched notch of dimming at every rounded
// corner (most visible on the circular Settings FAB).
const OUTSET = 8;
const GAP = 16;
const TOOLTIP_WIDTH = 320;
const ESTIMATED_HEIGHT = 190;

export default function TourOverlay() {
  const { active, stepIndex, steps, next, back, skip } = useTour();
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [rect, setRect] = useState(null);
  const step = steps[stepIndex];
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => { if (e.key === "Escape") skip(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, skip]);

  // "clusters-prompt" hides its own Next button on purpose — the user has to
  // actually click "See All" into /clusters, which this watches for instead.
  useEffect(() => {
    if (!active || step.id !== "clusters-prompt") return;
    if (location.pathname === "/clusters") next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stepIndex, location.pathname]);

  useEffect(() => {
    if (!active) return;
    if (!step.target) { setRect(null); return; }

    const el = document.querySelector(step.target);
    if (!el) { next(); return; }

    // The cluster orbs are absolutely positioned near the edges of their own
    // field container (e.g. one sits at left:4%, another at left:96% — see
    // src/data/clusters.js), each centered on that point via translate(-50%,-50%),
    // so their outer edges spill past the container's own layout box. Measuring
    // just the container clipped those edge orbs out of the spotlight entirely;
    // measuring the union of the orb buttons themselves fits all of them instead.
    const measure = () => {
      let r;
      if (step.id === "clusters-page") {
        const orbs = el.querySelectorAll("button");
        if (orbs.length) {
          let minTop = Infinity, minLeft = Infinity, maxRight = -Infinity, maxBottom = -Infinity;
          orbs.forEach((orb) => {
            const b = orb.getBoundingClientRect();
            minTop = Math.min(minTop, b.top);
            minLeft = Math.min(minLeft, b.left);
            maxRight = Math.max(maxRight, b.right);
            maxBottom = Math.max(maxBottom, b.bottom);
          });
          r = { top: minTop, left: minLeft, width: maxRight - minLeft, height: maxBottom - minTop };
        } else {
          r = el.getBoundingClientRect();
        }
      } else {
        r = el.getBoundingClientRect();
      }
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    // "theme" needs the Settings panel open to spotlight the toggle inside it.
    // Opening it flips state in a sibling component (SettingsPanel_1.jsx), whose
    // open/close transition (opacity + transform, 0.25s) settles well after this
    // click returns — and, like requestAnimationFrame elsewhere in this file,
    // transitionend isn't reliable in every environment. A fixed-delay re-measure
    // is what actually lands the ring on the toggle's final position.
    let openTimer;
    if (step.id === "theme") {
      const panel = document.querySelector('[data-tour="settings-panel"]');
      if (panel && getComputedStyle(panel).opacity === "0") {
        document.querySelector('[data-tour="settings-fab"]')?.click();
        openTimer = setTimeout(measure, 320);
      }
    }

    // behavior:"instant" is required here, not just the default — GlobalStyles.jsx
    // sets `scroll-behavior: smooth` on html/body/#root, so an unspecified behavior
    // inherits that and animates, leaving measure() below reading a mid-scroll
    // (still off-target) position. Instant scrolling applies synchronously, so
    // measuring right after it is enough — no need to wait a requestAnimationFrame,
    // which isn't guaranteed to fire promptly in every environment anyway.
    el.scrollIntoView({ block: "center", behavior: "instant" });
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(openTimer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stepIndex]);

  const handleNext = () => {
    // "clusters-page" only exists while on /clusters — its Next button doubles
    // as "return to the Dashboard" so the rest of the tour has a route to run on.
    if (step.id === "clusters-page") navigate("/");
    next();
  };

  if (!active) return null;

  const card = dark ? "#0F1E35" : "#FFFFFF";
  const txt = dark ? "#E8F0F8" : "#1A202C";
  const muted = dark ? "#7A98B8" : "#718096";
  const isCircle = step.radius === "50%";
  const holeX = rect ? rect.left - OUTSET : 0;
  const holeY = rect ? rect.top - OUTSET : 0;
  const holeW = rect ? rect.width + OUTSET * 2 : 0;
  const holeH = rect ? rect.height + OUTSET * 2 : 0;

  // Purely decorative (pointerEvents:none) — an SVG <mask> only affects rendering,
  // not hit-testing, so the masked-out "hole" would otherwise still swallow clicks
  // meant for the real page underneath. Real click-blocking is handled separately
  // below by plain invisible rects sized to the same hole, which can be given an
  // exact rectangular hit-test hole with no such caveat.
  const dimmer = (
    <svg
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none" }}
    >
      <defs>
        <mask id="tour-hole-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <rect x="0" y="0" width="100%" height="100%" fill="white" />
          {rect && (
            isCircle ? (
              <ellipse
                cx={holeX + holeW / 2} cy={holeY + holeH / 2}
                rx={holeW / 2} ry={holeH / 2}
                fill="black"
                style={{ transition: "cx 0.2s ease, cy 0.2s ease, rx 0.2s ease, ry 0.2s ease" }}
              />
            ) : (
              <rect
                x={holeX} y={holeY} width={holeW} height={holeH} rx={step.radius ?? 20}
                fill="black"
                style={{ transition: "x 0.2s ease, y 0.2s ease, width 0.2s ease, height 0.2s ease" }}
              />
            )
          )}
        </mask>
      </defs>
      <rect x="0" y="0" width="100%" height="100%" fill="rgba(20,24,20,0.55)" mask="url(#tour-hole-mask)" />
    </svg>
  );

  // Real click-blocking — four plain, invisible rectangles framing the same hole
  // (or one full-cover rect when there's no target). Separate from `dimmer` above
  // since SVG masking doesn't affect hit-testing, only painting.
  const blockers = rect ? (
    <>
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: Math.max(0, holeY), pointerEvents: "auto" }} />
      <div style={{ position: "fixed", top: holeY + holeH, left: 0, right: 0, bottom: 0, pointerEvents: "auto" }} />
      <div style={{ position: "fixed", top: holeY, left: 0, width: Math.max(0, holeX), height: holeH, pointerEvents: "auto" }} />
      <div style={{ position: "fixed", top: holeY, left: holeX + holeW, right: 0, height: holeH, pointerEvents: "auto" }} />
    </>
  ) : (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "auto" }} />
  );

  const ring = rect && (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: holeY, left: holeX, width: holeW, height: holeH,
        border: "2px solid rgba(168,224,108,0.85)",
        borderRadius: step.radius ?? 20,
        boxShadow: "0 0 0 5px rgba(123,199,77,0.16), 0 0 28px rgba(123,199,77,0.4)",
        pointerEvents: "none",
        transition: "top 0.2s ease, left 0.2s ease, width 0.2s ease, height 0.2s ease, border-radius 0.2s ease",
      }}
    />
  );

  let tooltipStyle;
  if (rect) {
    // Estimated rather than measured (content is short and fixed-shape, so this
    // stays accurate enough) — lets the tooltip be clamped fully on-screen even
    // when the target itself is tall (e.g. the Lessons panel spans most of the
    // viewport, so "below" and "above the rect" can both be off-screen).
    const spaceBelow = window.innerHeight - (rect.top + rect.height + OUTSET);
    const placeBelow = spaceBelow > ESTIMATED_HEIGHT + GAP;
    let top = placeBelow
      ? rect.top + rect.height + OUTSET + GAP
      : rect.top - OUTSET - GAP - ESTIMATED_HEIGHT;
    top = Math.min(Math.max(top, 16), window.innerHeight - ESTIMATED_HEIGHT - 16);
    let left = rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2;
    left = Math.min(Math.max(left, 16), window.innerWidth - TOOLTIP_WIDTH - 16);
    tooltipStyle = { position: "fixed", top, left };
  } else {
    tooltipStyle = { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)" };
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1100, animation: "mmm-fade 0.2s ease", pointerEvents: "none" }}>
      {dimmer}
      {blockers}
      {ring}
      <div
        style={{
          ...tooltipStyle,
          width: TOOLTIP_WIDTH, maxWidth: "calc(100vw - 32px)",
          background: card, borderRadius: 16, padding: "22px 24px",
          boxShadow: dark ? "0 24px 60px rgba(0,0,0,0.55)" : "0 24px 60px rgba(0,0,0,0.18)",
          animation: "mmm-slide-up 0.22s cubic-bezier(0.34,1.4,0.64,1)",
          fontFamily: "'Quicksand',sans-serif",
          pointerEvents: "auto",
        }}
      >
        <div style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 18, color: txt, marginBottom: 6 }}>
          {step.title}
        </div>
        <div style={{ fontSize: 14, color: muted, marginBottom: 18, lineHeight: 1.5 }}>
          {step.body}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: muted, whiteSpace: "nowrap" }}>
            {stepIndex + 1} of {steps.length}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {stepIndex < steps.length - 1 && (
              <button
                onClick={skip}
                style={{ background: "none", border: "none", cursor: "pointer", color: muted, fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13, padding: 0 }}
              >
                Skip tour
              </button>
            )}
            {stepIndex > 0 && !step.hideBack && (
              <button
                onClick={back}
                style={{
                  background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                  border: "none", borderRadius: 10, cursor: "pointer", color: txt,
                  fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 13, padding: "9px 16px",
                }}
              >
                Back
              </button>
            )}
            {!step.forceInteraction && (
              <button
                onClick={handleNext}
                style={{
                  background: "linear-gradient(135deg,#7BC74D,#A8E06C)", border: "none", borderRadius: 10,
                  cursor: "pointer", color: "#fff", fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 13,
                  padding: "9px 18px", boxShadow: "0 4px 14px rgba(123,199,77,0.4)",
                }}
              >
                {step.nextLabel ?? (stepIndex === steps.length - 1 ? "Got it" : "Next")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
