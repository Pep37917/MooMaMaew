import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mmm_user")); }
    catch { return null; }
  });
  const [modal, setModal] = useState({ open: false, view: "signin" });

  const openModal  = (view = "signin") => setModal({ open: true, view });
  const closeModal = () => setModal(m => ({ ...m, open: false }));

  const signIn = (email, password) => {
    const stored = JSON.parse(localStorage.getItem(`mmm_acct_${email}`) || "null");
    if (!stored || stored.password !== password) throw new Error("Invalid email or password");
    const u = { name: stored.name, email };
    setUser(u);
    localStorage.setItem("mmm_user", JSON.stringify(u));
  };

  const signUp = (name, email, password) => {
    if (localStorage.getItem(`mmm_acct_${email}`)) throw new Error("Email already in use");
    localStorage.setItem(`mmm_acct_${email}`, JSON.stringify({ name, email, password }));
    const u = { name, email };
    setUser(u);
    localStorage.setItem("mmm_user", JSON.stringify(u));
    localStorage.setItem("mmm_tour_pending", "1");
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem("mmm_user");
  };

  return (
    <AuthContext.Provider value={{ user, modal, openModal, closeModal, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
