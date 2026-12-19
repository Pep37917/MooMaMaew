import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, setSessionExpiredHandler, tokens } from "../api/client.js";

const AuthContext = createContext(null);
const USER_KEY = "mmm_user"; // display info only (name/email/role) — never a password or token

const readUser = () => {
  try { return tokens.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null; } catch { return null; }
};
const writeUser = (u) => {
  try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch { /* private mode */ }
};

// The prototype kept accounts (with plain-text passwords) in localStorage under
// mmm_acct_<email>. Wipe any left in this browser.
function purgeLegacyAccounts() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("mmm_acct_")).forEach((k) => localStorage.removeItem(k));
  } catch { /* private mode */ }
}

// A link from the password-reset email: /reset-password#uid=…&token=…
const RESET_PATH = "/reset-password";
function initialModal() {
  if (window.location.pathname !== RESET_PATH) return { open: false, view: "signin", expired: false };
  const params = new URLSearchParams(window.location.hash.slice(1));
  return {
    open: true, view: "reset", expired: false,
    reset: { uid: params.get("uid") ?? "", token: params.get("token") ?? "" },
  };
}

export function AuthProvider({ children }) {
  // Optimistic: show the last signed-in user immediately, then confirm with /auth/me.
  const [user, setUser] = useState(readUser);
  const [modal, setModal] = useState(initialModal);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // The modal already holds the reset token; take it out of the address bar and history.
  useEffect(() => {
    if (pathname === RESET_PATH) navigate("/", { replace: true });
  }, [pathname, navigate]);

  const applySession = useCallback((pair) => {
    tokens.set(pair);
    const u = { name: pair.user.name, email: pair.user.email, role: pair.user.role };
    writeUser(u);
    setUser(u);
  }, []);

  const clearSession = useCallback(() => {
    tokens.clear();
    writeUser(null);
    setUser(null);
  }, []);

  useEffect(() => {
    purgeLegacyAccounts();
    // A session that can't be refreshed: keep the page where it is and ask the
    // learner to sign in again, so a review in progress isn't thrown away (doc 2.2).
    setSessionExpiredHandler(() => setModal({ open: true, view: "signin", expired: true }));
    if (tokens.get()) {
      api.get("/auth/me").then(
        (u) => { writeUser(u); setUser({ name: u.name, email: u.email, role: u.role }); },
        (err) => { if (err.status === 401) clearSession(); },
      );
    }
  }, [clearSession]);

  const openModal = (view = "signin") => setModal({ open: true, view, expired: false });
  const closeModal = () => {
    // Dismissing the "session expired" prompt without signing in ends the session.
    if (modal.expired && !tokens.get()) clearSession();
    setModal((m) => ({ ...m, open: false, expired: false }));
  };

  const signIn = async (email, password) => {
    const pair = await api.public.post("/auth/login", { email, password });
    applySession(pair);
  };

  const signUp = async (name, email, password) => {
    const pair = await api.public.post("/auth/signup", { name, email, password });
    applySession(pair);
    try { localStorage.setItem("mmm_tour_pending", "1"); } catch { /* private mode */ }
  };

  const signInWithGoogle = async (credential) => {
    const pair = await api.public.post("/auth/google", { credential });
    applySession(pair);
    if (pair.created) {
      try { localStorage.setItem("mmm_tour_pending", "1"); } catch { /* private mode */ }
    }
  };

  const forgotPassword = (email) => api.public.post("/auth/password/forgot", { email });

  const resetPassword = async (password) => {
    const pair = await api.public.post("/auth/password/reset", { ...modal.reset, password });
    applySession(pair);
  };

  const signOut = () => {
    const refresh = tokens.get()?.refresh;
    if (refresh) api.public.post("/auth/logout", { refresh }).catch(() => {});
    clearSession();
  };

  return (
    <AuthContext.Provider value={{
      user, modal, openModal, closeModal, signIn, signUp, signInWithGoogle, forgotPassword, resetPassword, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
