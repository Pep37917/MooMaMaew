export default function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Quicksand:wght@400;500;600;700&display=swap');

      *, *::before, *::after { box-sizing: border-box; }
      html, body, #root { margin: 0; padding: 0; width: 100%; min-height: 100vh; scroll-behavior: smooth; }
      body { font-family: 'Quicksand', sans-serif; -webkit-font-smoothing: antialiased; }

      @keyframes cloud-drift-1 { 0% { transform: translateX(-60px); } 100% { transform: translateX(calc(100vw + 60px)); } }
      @keyframes cloud-drift-2 { 0% { transform: translateX(-80px); } 100% { transform: translateX(calc(100vw + 80px)); } }
      @keyframes cloud-drift-3 { 0% { transform: translateX(-100px); } 100% { transform: translateX(calc(100vw + 100px)); } }
      @keyframes birds-fly { 0% { transform: translateX(-80px) translateY(0); } 40% { transform: translateX(40vw) translateY(-18px); } 100% { transform: translateX(calc(100vw + 80px)) translateY(4px); } }
      @keyframes birds-fly-2 { 0% { transform: translateX(-60px); } 50% { transform: translateX(50vw) translateY(-12px); } 100% { transform: translateX(calc(100vw + 60px)); } }
      @keyframes elephant-sway { 0%, 100% { transform: rotate(-1.5deg) translateY(0); } 50% { transform: rotate(1.5deg) translateY(-4px); } }
      @keyframes sparkle { 0%, 100% { opacity: 0.2; transform: scale(0.7); } 50% { opacity: 1; transform: scale(1.4); } }
      @keyframes boat-rock { 0%, 100% { transform: rotate(-1.5deg) translateY(0); } 50% { transform: rotate(1.5deg) translateY(-5px); } }
      @keyframes boat-float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
      @keyframes lantern-rise {
        0%   { transform: translateY(0)      translateX(0px)  rotate(-2deg); opacity: 0;    }
        5%   { opacity: 0.90; }
        30%  { transform: translateY(-28vh)  translateX(10px) rotate(1.5deg);  opacity: 0.88; }
        58%  { transform: translateY(-55vh)  translateX(-8px) rotate(-1.5deg); opacity: 0.65; }
        80%  { transform: translateY(-80vh)  translateX(6px)  rotate(1deg);    opacity: 0.28; }
        100% { transform: translateY(-110vh) translateX(0px)  rotate(-1deg);   opacity: 0;    }
      }
      @keyframes float-krathong { 0%, 100% { transform: translateX(0) translateY(0) rotate(-2deg); opacity: 1; } 50% { transform: translateX(12px) translateY(-6px) rotate(2deg); opacity: 1; } }
      @keyframes mmm-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes mmm-slide-up { from { opacity: 0; transform: translateY(28px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes mmm-pop { 0% { opacity: 0; transform: translateY(12px) scale(0.9); } 65% { opacity: 1; transform: translateY(-3px) scale(1.04); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes mmm-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes bar-shine { 0% { transform: translateX(-140%); } 100% { transform: translateX(240%); } }
      @keyframes float-soft { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
      @keyframes ring-draw { from { stroke-dashoffset: var(--ring-len); } to { stroke-dashoffset: var(--ring-off); } }
      @keyframes glow-pulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.85; } }

      /* Freezes every looping animation inside a scene that's scrolled out of
         view. animation-play-state isn't inherited, hence the descendant
         selector — one class toggle stops all of a scene's clouds/boats/
         elephants at once instead of the browser compositing frames nobody
         is looking at. */
      .mmm-scene-idle, .mmm-scene-idle * { animation-play-state: paused !important; }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
      }
      @media (max-width: 768px) {
        .mmm-desktop-nav { display: none !important; }
        .mmm-hamburger { display: flex !important; }
        .mmm-footer-grid { grid-template-columns: 1fr !important; gap: 36px !important; }
        .mmm-footer-bottom { flex-direction: column !important; align-items: flex-start !important; gap: 14px !important; }
      }
    `}</style>
  );
}
