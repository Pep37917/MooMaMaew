import { createContext, useContext, useRef, useState, useCallback, useEffect } from "react";

const UndoContext = createContext(null);
const MAX_DEPTH = 20;
const TOAST_MS = 1800;

export function UndoProvider({ children }) {
  const stackRef = useRef([]);        // [{ id, label, undo }] — ref, not state: pushing
  const nextIdRef = useRef(1);        // an entry should never trigger a re-render
  const toastTimerRef = useRef(null);
  const [toast, setToast] = useState(null); // the only reactive piece
  // Real browser history (via react-router) now owns page-to-page "back" — set once
  // from LandingPage_1.jsx, which is mounted inside <BrowserRouter> and can call
  // useNavigate(). A ref (not state) since it's write-once-ish and shouldn't re-render.
  const backFallbackRef = useRef(null);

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

  const setBackFallback = useCallback((fn) => {
    backFallbackRef.current = fn;
  }, []);

  // Fine-grained undo entries (e.g. "un-answer this review") always take priority.
  // Once the stack is empty, Cmd+Z defers to the browser's own back button so both
  // share one real history timeline instead of a second, easily-desynced stack —
  // no toast for this path, matching the browser back button's own silence.
  const runUndo = useCallback(() => {
    const entry = stackRef.current.pop();
    if (!entry) {
      backFallbackRef.current?.();
      return;
    }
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
    <UndoContext.Provider value={{ pushUndo, discardUndo, setBackFallback, toast }}>
      {children}
    </UndoContext.Provider>
  );
}

export function useUndo() {
  const ctx = useContext(UndoContext);
  if (!ctx) throw new Error("useUndo must be inside UndoProvider");
  return ctx;
}
