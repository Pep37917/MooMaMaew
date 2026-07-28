import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTour } from "../context/TourContext.jsx";
import { useTheme } from "../ThemeContext_1.jsx";

// Rectangular dim bands (not an SVG mask) around the target, plus a rounded
// highlight ring drawn on top — cheap to compute from a single getBoundingClientRect,
// good enough for a quick tour. The one visible tradeoff: very rounded targets (the
// Settings FAB) show a sliver of dimming at the ring's corners since the bands
// themselves are square.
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

    const measure = () => {
      const r = el.getBoundingClientRect();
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
  const dim = "rgba(0,0,0,0.55)";

  let bands;
  if (rect) {
    const top = rect.top - OUTSET;
    const left = rect.left - OUTSET;
    const right = rect.left + rect.width + OUTSET;
    const bottom = rect.top + rect.height + OUTSET;
    bands = (
      <>
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: Math.max(0, top), background: dim, pointerEvents: "auto" }} />
        <div style={{ position: "fixed", top: bottom, left: 0, right: 0, bottom: 0, background: dim, pointerEvents: "auto" }} />
        <div style={{ position: "fixed", top, left: 0, width: Math.max(0, left), height: bottom - top, background: dim, pointerEvents: "auto" }} />
        <div style={{ position: "fixed", top, left: right, right: 0, height: bottom - top, background: dim, pointerEvents: "auto" }} />
      </>
    );
  } else {
    bands = <div style={{ position: "fixed", inset: 0, background: dim, pointerEvents: "auto" }} />;
  }

  const ring = rect && (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: rect.top - OUTSET, left: rect.left - OUTSET,
        width: rect.width + OUTSET * 2, height: rect.height + OUTSET * 2,
        border: "3px solid #7BC74D", borderRadius: step.radius ?? 20,
        boxShadow: "0 0 0 4px rgba(123,199,77,0.25), 0 0 24px rgba(123,199,77,0.5)",
        pointerEvents: "none",
        transition: "top 0.2s ease, left 0.2s ease, width 0.2s ease, height 0.2s ease",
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
      {bands}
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
