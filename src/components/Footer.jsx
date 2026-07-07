const nunito = "'Nunito',sans-serif";
const quicksand = "'Quicksand',sans-serif";

const linkStyle = {
  color: "rgba(255,255,255,0.72)",
  textDecoration: "none",
  fontFamily: quicksand,
  fontWeight: 600,
  fontSize: 14.5,
  display: "flex",
  alignItems: "center",
  gap: 8,
  transition: "color 0.2s, transform 0.2s",
};

function FooterLink({ icon, label, href = "#" }) {
  return (
    <a
      href={href}
      style={linkStyle}
      onMouseEnter={e => { e.currentTarget.style.color = "#A8E06C"; e.currentTarget.style.transform = "translateX(3px)"; }}
      onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.72)"; e.currentTarget.style.transform = "translateX(0)"; }}
    >
      <span style={{ display: "flex", width: 16, height: 16, flexShrink: 0, opacity: 0.8 }}>{icon}</span>
      {label}
    </a>
  );
}

function ColumnHeading({ children }) {
  return (
    <h4 style={{ margin: "0 0 18px", fontFamily: nunito, fontWeight: 800, fontSize: 15, color: "#fff", letterSpacing: "0.04em", textTransform: "uppercase", opacity: 0.9 }}>
      {children}
    </h4>
  );
}

export default function Footer() {
  return (
    <footer style={{ position: "relative", background: "linear-gradient(160deg,#16281C 0%,#0E1C13 100%)", fontFamily: quicksand, overflow: "hidden" }}>

      {/* top decorative wave divider, echoing the river motif from the rest of the site */}
      <svg viewBox="0 0 1440 60" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: 44 }} aria-hidden="true">
        <path d="M0 22 Q 360 60 720 24 T 1440 22 V0 H0 Z" fill="#0E1C13" opacity="0.001" />
        <path d="M0 30 Q 360 -6 720 30 T 1440 30" fill="none" stroke="#7BC74D" strokeOpacity="0.25" strokeWidth="2" />
      </svg>

      {/* ambient glow blobs to match dashboard/landing ambience */}
      <div aria-hidden="true" style={{ position: "absolute", top: -80, left: "10%", width: 280, height: 280, borderRadius: "50%", background: "#7BC74D", opacity: 0.06, filter: "blur(60px)", pointerEvents: "none" }} />
      <div aria-hidden="true" style={{ position: "absolute", bottom: -100, right: "8%", width: 260, height: 260, borderRadius: "50%", background: "#5B9FD6", opacity: 0.05, filter: "blur(60px)", pointerEvents: "none" }} />

      <div style={{ position: "relative", maxWidth: 1280, margin: "0 auto", padding: "8px 24px 40px" }}>

        <div className="mmm-footer-grid" style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 48, paddingBottom: 40 }}>

          {/* ── brand column ── */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <PawGraphic />
              <span style={{ fontFamily: nunito, fontWeight: 900, fontSize: 24, color: "#fff", letterSpacing: "-0.5px" }}>MooMaMaew</span>
            </div>
            <p style={{ margin: "0 0 22px", color: "rgba(255,255,255,0.6)", fontSize: 14.5, lineHeight: 1.6, maxWidth: 280 }}>
              Learn Thai the fun way — bite-sized lessons, playful reviews, and a streak worth keeping.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <FooterLink href="mailto:hello@moomamaew.co" icon={<MailIcon />} label="hello@moomamaew.co" />
              <FooterLink href="tel:+6621234567" icon={<PhoneIcon />} label="+66 2 123 4567" />
            </div>
          </div>

          {/* ── company ── */}
          <div>
            <ColumnHeading>Company</ColumnHeading>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FooterLink href="#about" icon={<InfoIcon />} label="About" />
              <FooterLink href="#contact" icon={<ChatIcon />} label="Contact Us" />
              <FooterLink href="#help" icon={<HelpIcon />} label="Help Center" />
            </div>
          </div>

          {/* ── legal ── */}
          <div>
            <ColumnHeading>Legal</ColumnHeading>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FooterLink href="#tos" icon={<DocIcon />} label="Terms of Service" />
              <FooterLink href="#cookies" icon={<CookieIcon />} label="Cookies Policy" />
            </div>
          </div>

          {/* ── developers ── */}
          <div>
            <ColumnHeading>Developers</ColumnHeading>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FooterLink href="#api" icon={<CodeIcon />} label="API" />
              <a
                href="#status"
                style={{ ...linkStyle }}
                onMouseEnter={e => { e.currentTarget.style.color = "#A8E06C"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.72)"; }}
              >
                <span style={{ position: "relative", display: "flex", width: 16, height: 16, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ position: "absolute", width: 8, height: 8, borderRadius: "50%", background: "#7BC74D", animation: "glow-pulse 2.2s ease-in-out infinite" }} />
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#7BC74D" }} />
                </span>
                Web Status
              </a>
            </div>
          </div>
        </div>

        {/* ── divider ── */}
        <div style={{ height: 1, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)" }} />

        {/* ── bottom bar ── */}
        <div className="mmm-footer-bottom" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, paddingTop: 22 }}>
          <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600 }}>
            © {new Date().getFullYear()} MooMaMaew. All rights reserved.
          </span>
          <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 600, letterSpacing: "0.04em" }}>
            Made with ❤️ in Thailand
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ── brand mark: a friendly paw + lotus mash-up ── */
function PawGraphic() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="15" cy="15" r="15" fill="#7BC74D" opacity="0.18" />
      <ellipse cx="15" cy="19" rx="6.5" ry="5.2" fill="#7BC74D" />
      <circle cx="8.5" cy="11.5" r="2.6" fill="#7BC74D" />
      <circle cx="13" cy="8" r="2.6" fill="#7BC74D" />
      <circle cx="17" cy="8" r="2.6" fill="#7BC74D" />
      <circle cx="21.5" cy="11.5" r="2.6" fill="#7BC74D" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 6.5 12 13l8.5-6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <path d="M5 4h3.2l1.4 4.6-2.2 1.6a13 13 0 0 0 6.4 6.4l1.6-2.2 4.6 1.4V19a2 2 0 0 1-2.2 2A16 16 0 0 1 3 6.2 2 2 0 0 1 5 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="8.2" r="1.1" fill="currentColor" />
      <path d="M12 11.5v5.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v7A2.5 2.5 0 0 1 17.5 15H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 12.5v-7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9.6 9.4a2.4 2.4 0 1 1 3.6 2.1c-.9.55-1.2 1-1.2 1.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="1" fill="currentColor" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <path d="M6.5 3h8L19 6.5V19a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8 11h8M8 14.5h8M8 8h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function CookieIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <path d="M20 12.5A8 8 0 1 1 11.5 4a3 3 0 0 0 4 4 3 3 0 0 0 4.5 4.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="9.5" cy="11" r="1" fill="currentColor" />
      <circle cx="13.5" cy="14.5" r="1" fill="currentColor" />
      <circle cx="9.8" cy="15.8" r="1" fill="currentColor" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
      <path d="m9 7-5 5 5 5M15 7l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
