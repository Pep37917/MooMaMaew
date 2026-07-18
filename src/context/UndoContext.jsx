import { createContext, useContext, useRef, useState, useCallback, useEffect } from "react";

const UndoContext = createContext(null);
const MAX_DEPTH = 20;
const TOAST_MS = 1800;

export function UndoProvider({ children }) {
  const stackRef = useRef([]);        // [{ id, label, undo }] — ref, not state: pushing
  const nextIdRef = useRef(1);        // an entry should never trigger a re-render
  const toastTimerRef = useRef(null);
  const [toast, setToast] = useState(null); // the only reactive piece

  const pushUndo = useCallback(({ label, undo }) => {
    const id = nextIdRef.current++;
    stackRef.current.push({ id, label, undo });
    if (stackRef.current.length > MAX_DEPTH) stackRef.current.shift();
    return id; // callers can discardUndo(id) if the entry goes stale (e.g. unmount)
  }, []);

  const discardUndo = useCallback((id) => {
    if (id == null) return;
    stackRef.current = stackRef.current.filter((e) => e.id !== id);
  }, []);

  const runUndo = useCallback(() => {
    const entry = stackRef.current.pop();
    if (!entry) return;
    entry.undo();
    clearTimeout(toastTimerRef.current);
    setToast({ id: entry.id, label: entry.label });
    toastTimerRef.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  // Global Cmd+Z / Ctrl+Z, skipped whenever a text field has focus so native
  // browser text-editing undo stays untouched there.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      if (e.key.toLowerCase() !== "z") return;
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      e.preventDefault();
      runUndo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [runUndo]);

  return (
    <UndoContext.Provider value={{ pushUndo, discardUndo, toast }}>
      {children}
    </UndoContext.Provider>
  );
}

export function useUndo() {
  const ctx = useContext(UndoContext);
  if (!ctx) throw new Error("useUndo must be inside UndoProvider");
  return ctx;
}
