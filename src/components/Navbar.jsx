import { useState } from "react";
import { useTheme } from "../ThemeContext_1.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { theme } = useTheme();
  const { user, signOut, openModal } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const bg     = theme === "dark" ? "#0F1E35" : "#FFFFFF";
  const text   = theme === "dark" ? "#E8F0F8" : "#2D3748";
  const border = theme === "dark" ? "#1E3050" : "#F0F4F8";
  const muted  = theme === "dark" ? "#7A98B8" : "#718096";

  const navLink = (label, href) => (
    <a key={label} href={href}
      style={{ color: text, textDecoration: "none", fontWeight: 600, fontSize: 15, transition: "color 0.2s" }}
      onMouseEnter={e => e.target.style.color = "#7BC74D"}
      onMouseLeave={e => e.target.style.color = text}
    >{label}</a>
  );

  return (
    <nav style={{ position: "sticky", top: 0, zIndex: 100, background: bg, borderBottom: `1px solid ${border}`, fontFamily: "'Quicksand',sans-serif", transition: "background 0.4s" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <a href="/" style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 26, color: "#7BC74D", textDecoration: "none", letterSpacing: "-0.5px" }}>MooMaMaew</a>

        {/* Desktop nav */}
        <div style={{ display: "flex", alignItems: "center", gap: 24 }} className="mmm-desktop-nav">
          {navLink("Features", "#features")}
          {navLink("Get Started", "#start")}

          {user ? (
            <>
              {/* Avatar + name */}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: "50%",
                  background: "linear-gradient(135deg,#7BC74D,#A8E06C)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 15, color: "#fff",
                  flexShrink: 0,
                }}>
                  {user.name[0].toUpperCase()}
                </div>
                <span style={{ color: text, fontWeight: 700, fontSize: 14 }}>{user.name}</span>
              </div>
              <button onClick={signOut} style={{
                background: "none", border: `1.5px solid ${border}`, borderRadius: 50,
                color: muted, fontFamily: "'Quicksand',sans-serif", fontWeight: 600, fontSize: 14,
                padding: "7px 18px", cursor: "pointer", transition: "border-color 0.2s, color 0.2s",
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#FC8181"; e.currentTarget.style.color = "#FC8181"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = border; e.currentTarget.style.color = muted; }}
              >Sign out</button>
            </>
          ) : (
            <>
              <button onClick={() => openModal("signin")} style={{
                background: "none", border: "none", color: text,
                fontFamily: "'Quicksand',sans-serif", fontWeight: 600, fontSize: 15, cursor: "pointer",
                transition: "color 0.2s", padding: 0,
              }}
                onMouseEnter={e => e.target.style.color = "#7BC74D"}
                onMouseLeave={e => e.target.style.color = text}
              >Sign in</button>
              <button onClick={() => openModal("signup")} style={{
                background: "linear-gradient(135deg,#7BC74D,#A8E06C)", border: "none",
                color: "#fff", padding: "10px 28px", borderRadius: 50, cursor: "pointer",
                fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 15,
                boxShadow: "0 2px 12px rgba(123,199,77,0.35)", transition: "transform 0.2s, box-shadow 0.2s",
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(123,199,77,0.5)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 2px 12px rgba(123,199,77,0.35)"; }}
              >Join Us</button>
            </>
          )}
        </div>

        {/* Hamburger */}
        <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"
          style={{ display: "none", flexDirection: "column", gap: 5, background: "none", border: "none", cursor: "pointer", padding: 4 }}
          className="mmm-hamburger"
        >
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              display: "block", width: 24, height: 2.5, background: text, borderRadius: 2,
              transition: "transform 0.3s, opacity 0.3s",
              transform: menuOpen ? (i === 0 ? "rotate(45deg) translate(5px,5px)" : i === 2 ? "rotate(-45deg) translate(5px,-5px)" : "none") : "none",
              opacity: menuOpen && i === 1 ? 0 : 1,
            }}/>
          ))}
        </button>
      </div>

      {/* Mobile menu */}
      <div style={{ display: menuOpen ? "flex" : "none", flexDirection: "column", alignItems: "center", gap: 16, padding: "16px 24px 24px", background: bg, borderTop: `1px solid ${border}` }}>
        <a href="#features" onClick={() => setMenuOpen(false)} style={{ color: text, textDecoration: "none", fontWeight: 600, fontSize: 16 }}>Features</a>
        <a href="#start"    onClick={() => setMenuOpen(false)} style={{ color: text, textDecoration: "none", fontWeight: 600, fontSize: 16 }}>Get Started</a>
        {user ? (
          <>
            <span style={{ color: text, fontWeight: 700, fontSize: 15 }}>Hi, {user.name}!</span>
            <button onClick={() => { signOut(); setMenuOpen(false); }} style={{
              background: "none", border: `1.5px solid ${border}`, borderRadius: 50,
              color: muted, fontFamily: "'Quicksand',sans-serif", fontWeight: 600, fontSize: 15,
              padding: "10px 0", cursor: "pointer", width: "100%",
            }}>Sign out</button>
          </>
        ) : (
          <>
            <button onClick={() => { openModal("signin"); setMenuOpen(false); }} style={{
              background: "none", border: "none", color: text,
              fontFamily: "'Quicksand',sans-serif", fontWeight: 600, fontSize: 16, cursor: "pointer",
            }}>Sign in</button>
            <button onClick={() => { openModal("signup"); setMenuOpen(false); }} style={{
              background: "linear-gradient(135deg,#7BC74D,#A8E06C)", border: "none",
              color: "#fff", padding: "12px 0", borderRadius: 50, cursor: "pointer",
              fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 16,
              width: "100%", textAlign: "center",
            }}>Join Us</button>
          </>
        )}
      </div>
    </nav>
  );
}
