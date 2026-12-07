/**
 * Shared loading / error screens for anything fetched from the API.
 *   <LoadState error={error} onRetry={reload} onBack={onBack} />
 * With no `error` it shows a spinner; with one, the server's message and Retry.
 * `compact` renders inline (inside a card) instead of a full-screen page.
 */
const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

export default function LoadState({ error, onRetry, onBack, compact = false, label = "Loading…" }) {
  const wrap = compact
    ? "flex flex-col items-center justify-center gap-3 py-10 text-center"
    : "min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-white dark:bg-[#0A1424]";

  if (!error) {
    return (
      <div className={wrap} style={quicksand} role="status" aria-live="polite">
        <span className="w-9 h-9 rounded-full border-4 border-[#DDE7D3] dark:border-[#1F3550] border-t-[#4E9A46] dark:border-t-[#A8E06C] animate-spin" aria-hidden="true" />
        <span className="text-[14px] text-[#7A8696] dark:text-[#8AA6C4]">{label}</span>
      </div>
    );
  }

  return (
    <div className={wrap} style={quicksand} role="alert">
      <p className="m-0 text-[17px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>
        Something went wrong
      </p>
      <p className="m-0 max-w-[420px] text-[14px] text-[#7A8696] dark:text-[#8AA6C4]">{error.message}</p>
      <div className="flex gap-3">
        {onRetry && error.status !== 401 && error.status !== 404 && (
          <button onClick={onRetry} className="rounded-full bg-[#4E9A46] text-white px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer hover:bg-[#3E7A2E] transition-colors" style={nunito}>
            Try again
          </button>
        )}
        {onBack && (
          <button onClick={onBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>
            Back
          </button>
        )}
      </div>
    </div>
  );
}
