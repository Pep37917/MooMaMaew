import { useState, useEffect } from "react";
import { useTheme } from "../ThemeContext_1.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/client.js";
import GoogleButton from "./GoogleButton.jsx";

const SUCCESS = {
  signin: ["🎉", "Welcome back!", "Great to see you again."],
  signup: ["🎉", "You're in!", "Your account has been created."],
  reset: ["🔑", "Password changed!", "You're signed in. Other devices were signed out."],
  forgot: ["📬", "Check your email", "If that address has an account, a reset link is on its way. It works for one hour."],
};
const SUBMIT = { signin: "Sign In", signup: "Create Account", forgot: "Send reset link", reset: "Save new password" };

export default function AuthModal() {
  const { theme } = useTheme();
  const { modal, closeModal, signIn, signUp, signInWithGoogle, forgotPassword, resetPassword } = useAuth();
  const [view, setView]       = useState("signin");
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState(false);

  const [config, setConfig]   = useState(null); // which extras the server offers

  useEffect(() => {
    if (!modal.open || config) return;
    api.public.get("/auth/config").then(setConfig, () => { /* email + password still work */ });
  }, [modal.open, config]);

  const dark = theme === "dark";
  const card    = dark ? "#0F1E35" : "#FFFFFF";
  const txt     = dark ? "#E8F0F8" : "#1A202C";
  const muted   = dark ? "#7A98B8" : "#718096";
  const inBg    = dark ? "#1A2E48" : "#F7FAFC";
  const inBdr   = dark ? "#2A4060" : "#E2E8F0";
  const tabBg   = dark ? "#1A2E48" : "#F0F4F8";
  const tabAct  = dark ? "#2A4060" : "#FFFFFF";

  useEffect(() => {
    if (modal.open) {
      setView(modal.view);
      setError(""); setSuccess(false);
      setName(""); setEmail(""); setPassword(""); setShowPw(false);
    }
  }, [modal.open, modal.view]);

  useEffect(() => {
    if (!modal.open) return;
    const onKey = (e) => { if (e.key === "Escape") closeModal(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal.open, closeModal]);

  const [busy, setBusy] = useState(false);

  const run = async (action, { stay = false } = {}) => {
    if (busy) return;
    setError("");
    try {
      setBusy(true);
      await action();
      setSuccess(true);
      if (!stay) setTimeout(closeModal, 1400);
    } catch (err) {
      // Server validation lists each problem; show them all, not just "invalid".
      const details = err.details?.map((d) => d.message).filter(Boolean);
      setError(details?.length ? details.join(" ") : err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (view === "signup" && !name.trim()) throw new Error("Please enter your name");
      if (view !== "signin" && view !== "forgot" && password.length < 8) {
        throw new Error("Password must be at least 8 characters");
      }
      if (view === "signin") await signIn(email, password);
      else if (view === "signup") await signUp(name.trim(), email, password);
      else if (view === "forgot") await forgotPassword(email);
      else await resetPassword(password);
    }, { stay: view === "forgot" });
  };

  const tabs = view === "signin" || view === "signup";
  const link = {
    background: "none", border: "none", cursor: "pointer", padding: 0,
    color: "#7BC74D", fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13,
  };

  const switchView = (v) => { setView(v); setError(""); };

  if (!modal.open) return null;

  return (
    <div
      onClick={closeModal}
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(0,0,0,0.58)",
        backdropFilter: "blur(7px)", WebkitBackdropFilter: "blur(7px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 20,
        animation: "mmm-fade 0.2s ease",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: card,
          borderRadius: 22,
          width: "100%", maxWidth: 420,
          padding: "40px 36px 32px",
          boxShadow: dark
            ? "0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)"
            : "0 24px 80px rgba(0,0,0,0.18)",
          position: "relative",
          animation: "mmm-slide-up 0.26s cubic-bezier(0.34,1.4,0.64,1)",
        }}
      >
        {/* Close */}
        <button
          onClick={closeModal}
          aria-label="Close"
          style={{
            position: "absolute", top: 14, right: 14,
            width: 32, height: 32, borderRadius: "50%",
            background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)",
            border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: muted, fontSize: 20, lineHeight: 1,
            transition: "background 0.2s",
          }}
          onMouseEnter={e => e.currentTarget.style.background = dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)"}
          onMouseLeave={e => e.currentTarget.style.background = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"}
        >×</button>

        {/* Branding */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 28, color: "#7BC74D", marginBottom: 4 }}>
            MooMaMaew
          </div>
          <div style={{ fontFamily: "'Quicksand',sans-serif", fontSize: 13, color: muted }}>
            เรียนภาษาไทยกับเรา · Learn Thai with us
          </div>
        </div>

        {modal.expired && !success && (
          <div role="status" style={{
            background: dark ? "rgba(123,199,77,0.12)" : "#F0F9EA", borderRadius: 9, padding: "10px 14px",
            marginBottom: 16, color: dark ? "#A8E06C" : "#3E7A2E",
            fontSize: 13, fontFamily: "'Quicksand',sans-serif", fontWeight: 600, textAlign: "center",
          }}>Your session has expired. Sign in again to pick up where you left off.</div>
        )}

        {!tabs && !success && (
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <h2 style={{ margin: "0 0 6px", fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 20, color: txt }}>
              {view === "forgot" ? "Forgot your password?" : "Choose a new password"}
            </h2>
            <p style={{ margin: 0, fontFamily: "'Quicksand',sans-serif", fontSize: 13, color: muted }}>
              {view === "forgot" ? "Enter your email and we'll send you a link to set a new one." : "At least 8 characters."}
            </p>
          </div>
        )}

        {/* Tab bar */}
        {tabs && <div style={{ display: "flex", background: tabBg, borderRadius: 12, padding: 4, marginBottom: 28 }}>
          {[["signin","Sign In"],["signup","Create Account"]].map(([v, label]) => (
            <button key={v} type="button" onClick={() => switchView(v)} style={{
              flex: 1, padding: "9px 0",
              background: view === v ? tabAct : "transparent",
              border: "none", borderRadius: 9, cursor: "pointer",
              fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13,
              color: view === v ? txt : muted,
              boxShadow: view === v ? "0 1px 6px rgba(0,0,0,0.1)" : "none",
              transition: "all 0.2s",
            }}>{label}</button>
          ))}
        </div>}

        {success ? (
          <div style={{ textAlign: "center", padding: "24px 0", fontFamily: "'Nunito',sans-serif" }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>{SUCCESS[view][0]}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#7BC74D", marginBottom: 6 }}>
              {SUCCESS[view][1]}
            </div>
            <div style={{ color: muted, fontSize: 14, fontFamily: "'Quicksand',sans-serif" }}>
              {SUCCESS[view][2]}
            </div>
          </div>
        ) : (
          <form key={view} onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {view === "signup" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13, color: txt }}>Your name</span>
                <input
                  type="text" value={name} onChange={e => setName(e.target.value)}
                  placeholder="e.g. Pep" required autoFocus
                  style={{ background: inBg, border: `1.5px solid ${inBdr}`, borderRadius: 10,
                    padding: "11px 14px", fontSize: 15, color: txt,
                    fontFamily: "'Quicksand',sans-serif", outline: "none", transition: "border-color 0.2s" }}
                  onFocus={e => e.target.style.borderColor = "#7BC74D"}
                  onBlur={e => e.target.style.borderColor = inBdr}
                />
              </label>
            )}

            {view !== "reset" && <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13, color: txt }}>Email</span>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" required autoFocus={view !== "signup"}
                style={{ background: inBg, border: `1.5px solid ${inBdr}`, borderRadius: 10,
                  padding: "11px 14px", fontSize: 15, color: txt,
                  fontFamily: "'Quicksand',sans-serif", outline: "none", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "#7BC74D"}
                onBlur={e => e.target.style.borderColor = inBdr}
              />
            </label>}

            {view !== "forgot" && <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 13, color: txt }}>
                {view === "reset" ? "New password" : "Password"}
              </span>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" required autoFocus={view === "reset"}
                  autoComplete={view === "signin" ? "current-password" : "new-password"}
                  style={{ background: inBg, border: `1.5px solid ${inBdr}`, borderRadius: 10,
                    padding: "11px 48px 11px 14px", fontSize: 15, color: txt, width: "100%",
                    fontFamily: "'Quicksand',sans-serif", outline: "none", transition: "border-color 0.2s",
                    boxSizing: "border-box" }}
                  onFocus={e => e.target.style.borderColor = "#7BC74D"}
                  onBlur={e => e.target.style.borderColor = inBdr}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer",
                  color: muted, fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 12,
                  padding: "0 2px",
                }}>{showPw ? "hide" : "show"}</button>
              </div>
            </label>}

            {view === "signin" && config?.passwordReset && (
              <button type="button" onClick={() => switchView("forgot")} style={{ ...link, alignSelf: "flex-end", marginTop: -6 }}>
                Forgot password?
              </button>
            )}

            {error && (
              <div style={{
                background: dark ? "rgba(220,53,69,0.12)" : "#FFF5F5",
                border: `1px solid ${dark ? "rgba(220,53,69,0.28)" : "#FED7D7"}`,
                borderRadius: 9, padding: "10px 14px",
                color: dark ? "#FC8181" : "#C53030",
                fontSize: 13, fontFamily: "'Quicksand',sans-serif", fontWeight: 600,
              }}>{error}</div>
            )}

            <button type="submit" disabled={busy} aria-busy={busy} style={{
              opacity: busy ? 0.7 : 1,
              background: "linear-gradient(135deg,#7BC74D,#A8E06C)",
              border: "none", borderRadius: 12, color: "#fff",
              fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 16,
              padding: "14px 0", cursor: "pointer", marginTop: 6,
              boxShadow: "0 4px 20px rgba(123,199,77,0.38)",
              transition: "transform 0.15s, box-shadow 0.15s",
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 6px 28px rgba(123,199,77,0.55)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(123,199,77,0.38)"; }}
            >
              {busy ? "Please wait…" : SUBMIT[view]}
            </button>

            {tabs && config?.googleClientId && (
              <>
                <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 12, color: muted, fontSize: 12, fontFamily: "'Quicksand',sans-serif" }}>
                  <span style={{ flex: 1, height: 1, background: inBdr }} />or<span style={{ flex: 1, height: 1, background: inBdr }} />
                </div>
                <GoogleButton
                  clientId={config.googleClientId} dark={dark} text={view === "signup" ? "signup_with" : "signin_with"}
                  onCredential={(credential) => run(() => signInWithGoogle(credential))}
                />
              </>
            )}

            <p style={{ textAlign: "center", margin: "4px 0 0", fontFamily: "'Quicksand',sans-serif", fontSize: 13, color: muted }}>
              {view === "signin" ? "No account? " : view === "signup" ? "Already have one? " : view === "reset" ? "Link not working? " : ""}
              <button type="button" onClick={() => switchView(view === "signin" ? "signup" : view === "reset" ? "forgot" : "signin")} style={link}>
                {view === "signin" ? "Create one" : view === "signup" ? "Sign in" : view === "reset" ? "Get a new one" : "Back to sign in"}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
