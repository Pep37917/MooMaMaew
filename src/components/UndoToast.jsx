import { useUndo } from "../context/UndoContext.jsx";

// Bottom-center, well clear of the settings gear FAB/panel (bottom:28,right:28).
// pointer-events:none so it can never intercept a click even if something did overlap.
export default function UndoToast() {
  const { toast } = useUndo();
  if (!toast) return null;
  return (
    <div
      key={toast.id} // remount per undo so the pop-in replays even for repeat labels
      role="status" aria-live="polite"
      style={{
        position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)",
        zIndex: 300, pointerEvents: "none",
        background: "rgba(26,32,44,0.92)", color: "#fff",
        padding: "10px 22px", borderRadius: 999,
        fontFamily: "'Quicksand',sans-serif", fontWeight: 700, fontSize: 14,
        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
        animation: "mmm-pop 0.35s cubic-bezier(.34,1.56,.64,1) both",
      }}
    >
      ↩︎ Undid: {toast.label}
    </div>
  );
}
