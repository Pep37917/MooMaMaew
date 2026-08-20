import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "./ThemeContext_1.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useTourActions } from "./context/TourContext.jsx";

export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { theme, festivalMode, toggleTheme, toggleFestival } = useTheme();
  // Festival Mode is a marketing-page flourish — signed-in users are on the
  // Dashboard and its subpages, where the lantern/firefly theme doesn't belong.
  const { user } = useAuth();
  const { startTour } = useTourActions();
  const navigate = useNavigate();

  return (
    <>
      {/* Gear FAB */}
      <button
        onClick={() => setOpen(!open)}
        aria-label="Settings"
        data-tour="settings-fab"
        style={{
          position: "fixed", bottom: 28, right: 28, zIndex: 200,
          width: 52, height: 52, borderRadius: "50%",
          background: "linear-gradient(135deg,#7BC74D,#A8E06C)",
          border: "none", cursor: "pointer", fontSize: 22, color: "#fff",
          boxShadow: "0 4px 20px rgba(123,199,77,0.45)",
          transition: "transform 0.35s cubic-bezier(.34,1.56,.64,1)",
          transform: open ? "rotate(90deg) scale(1.1)" : "rotate(0deg) scale(1)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >⚙</button>

      {/* Backdrop */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 198,
            background: "rgba(0,0,0,0.35)",
            animation: "mmm-fade 0.2s ease",
          }}
        />
      )}

      {/* Panel */}
      <div data-tour="settings-panel" style={{
        position: "fixed", bottom: 90, right: 28, zIndex: 199,
        width: 300, background: theme === "dark" ? "#1e293b" : "#fff",
        borderRadius: 20, padding: "20px 24px",
        boxShadow: "0 16px 48px rgba(0,0,0,0.18)",
        fontFamily: "'Quicksand',sans-serif",
        transition: "opacity 0.25s, transform 0.25s cubic-bezier(.34,1.56,.64,1)",
        opacity: open ? 1 : 0,
        transform: open ? "translateY(0) scale(1)" : "translateY(16px) scale(0.95)",
        pointerEvents: open ? "auto" : "none",
      }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:18, color: theme==="dark"?"#f0f4f8":"#2d3748" }}>
            Settings
          </span>
          <button onClick={() => setOpen(false)} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color: theme==="dark"?"#a0aec0":"#718096" }}>×</button>
        </div>

        {[
          { label: theme === "dark" ? "🌙 Dark Mode" : "☀️ Light Mode", desc: "Switch the vibe", on: theme === "dark", toggle: toggleTheme, tourId: "theme-toggle" },
          ...(!user ? [{ label: "🏮 Festival Mode", desc: "Loy Krathong lanterns & fireflies", on: festivalMode, toggle: toggleFestival }] : []),
        ].map(row => (
          <div key={row.label} style={{
            display:"flex", justifyContent:"space-between", alignItems:"center",
            padding:"12px 0", borderBottom:`1px solid ${theme==="dark"?"#334466":"#f0f0f0"}`,
          }}>
            <div>
              <div style={{ fontWeight:700, fontSize:14, color: theme==="dark"?"#f0f4f8":"#2d3748" }}>{row.label}</div>
              <div style={{ fontSize:12, color: theme==="dark"?"#a0aec0":"#718096" }}>{row.desc}</div>
            </div>
            <button
              onClick={row.toggle}
              data-tour={row.tourId}
              style={{
                width:48, height:26, borderRadius:13, border:"none", cursor:"pointer",
                background: row.on ? "linear-gradient(135deg,#7BC74D,#A8E06C)" : "#cbd5e0",
                position:"relative", transition:"background 0.3s", flexShrink:0,
              }}
            >
              <span style={{
                position:"absolute", top:3, left: row.on ? 25 : 3,
                width:20, height:20, borderRadius:"50%", background:"#fff",
                boxShadow:"0 2px 4px rgba(0,0,0,0.2)",
                transition:"left 0.3s cubic-bezier(.34,1.56,.64,1)",
                display:"block",
              }} />
            </button>
          </div>
        ))}

        {/* Replay Tour — signed-in only; navigates home first since the tour's
            spotlight targets (Lessons/Reviews/Streak) only exist on "/". */}
        {user && (
          <button
            onClick={() => { setOpen(false); navigate("/"); startTour(); }}
            style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "12px 0", border: "none", background: "none", cursor: "pointer", textAlign: "left",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: theme === "dark" ? "#f0f4f8" : "#2d3748" }}>🔁 Replay Tour</div>
              <div style={{ fontSize: 12, color: theme === "dark" ? "#a0aec0" : "#718096" }}>Take the quick tour again</div>
            </div>
          </button>
        )}
      </div>
    </>
  );
}
