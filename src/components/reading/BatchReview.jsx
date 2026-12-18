import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { acceptedMeanings, closestAnswer, lessonMatch } from "../../utils/grading.js";
import { api, submissionId } from "../../api/client.js";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Batch review — fires after every batch of read words (see VocabularyReadingSession).
 * words: the batch just read — word records from src/data/words.js.
 * onDone advances to the next reading batch (or finishes); onBack returns home.
 */
export default function BatchReview({ words, onDone, onBack }) {
  const { user } = useAuth();
  const [subPhase, setSubPhase] = useState("intro"); // "intro" | "quiz" | "summary"
  // A word leaves the queue only once it's answered correctly — get it wrong and it
  // goes to the *back* instead, so it comes around again rather than being
  // marked done. `words` (the batch prop) stays the fixed reference list for rendering
  // progress/summary; `queue` is the actual work-remaining order and can outlive a
  // single pass through `words`.
  const [queue, setQueue] = useState(words);
  const [meaning, setMeaning] = useState("");
  const [checked, setChecked] = useState(false);
  // wordId -> { meaningOk } captured on that word's FIRST attempt only — this is
  // what the summary grades on, since by definition every word is eventually correct.
  const [results, setResults] = useState({});
  // wordId -> attempt count, purely for the "took N tries" flavor text below.
  const [attempts, setAttempts] = useState({});

  const word = queue[0];
  const attemptNumber = word ? (attempts[word.id] ?? 0) + 1 : 1;
  const canCheck = meaning.trim().length > 0;
  // Forgiving lesson rule (see utils/grading.js): "the forest", "dark forests" and small typos count.
  const match = word ? lessonMatch(meaning, acceptedMeanings(word)) : null;
  const meaningOkNow = match !== null;
  const fullyCorrectNow = meaningOkNow;
  // Cheap enough to precompute so the button can say "See results" a beat early,
  // rather than always reading "Next" right up until the queue actually empties.
  const willFinishQueue = checked && queue.length === 1 && fullyCorrectNow;

  const check = useCallback(() => { if (canCheck) setChecked(true); }, [canCheck]);
  const next = useCallback(() => {
    // Logged server-side for the record (the server re-grades it with the same rule).
    // Lesson answers never move the review schedule, so a failed log mustn't block the quiz.
    api.post("/answers", { submissionId: submissionId(), word: word.id, kind: "lesson", meaning })
      .catch(() => {});
    setResults((r) => (word.id in r ? r : { ...r, [word.id]: { meaningOk: meaningOkNow } }));
    setAttempts((a) => ({ ...a, [word.id]: (a[word.id] ?? 0) + 1 }));
    setQueue((q) => {
      const rest = q.slice(1);
      return fullyCorrectNow ? rest : [...rest, word];
    });
    setMeaning("");
    setChecked(false);
  }, [word, meaning, meaningOkNow, fullyCorrectNow]);

  // Queue empties asynchronously (via the setQueue above), so this is what actually
  // hands off to the summary — not `next()` itself, which can't yet know the queue's
  // new length at the point it fires.
  useEffect(() => {
    if (subPhase === "quiz" && queue.length === 0) setSubPhase("summary");
  }, [subPhase, queue]);

  // Keyboard-only path: Enter checks the answer, then advances — works regardless of
  // what's focused, so a mouse is never required. Re-subscribes every render (via check/next,
  // which are recreated each render) so the handler always closes over current state.
  useEffect(() => {
    if (subPhase !== "quiz") return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        checked ? next() : check();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [subPhase, checked, check, next]);

  /* ─────────────────────────── intro banner ─────────────────────────── */
  if (subPhase === "intro") {
    return (
      <Shell onBack={onBack} user={user}>
        <div className="flex-1 flex items-center justify-center px-6 py-14">
          <div className="max-w-[520px] text-center" style={{ animation: "mmm-pop 0.5s cubic-bezier(.34,1.56,.64,1) both" }}>
            <div
              className="mx-auto mb-6 flex items-center justify-center w-20 h-20 rounded-3xl bg-linear-to-br from-[#7BC74D] to-[#A8E06C] text-[40px] shadow-[0_10px_28px_rgba(123,199,77,0.4)]"
              style={{ animation: "float-soft 4s ease-in-out infinite" }}
              aria-hidden="true"
            >
              🎉
            </div>
            <h2 className="m-0 text-[clamp(26px,4vw,34px)] font-black text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
              Batch complete!
            </h2>
            <p className="m-0 mt-3 text-[16px] leading-relaxed text-[#5A6A78] dark:text-[#9FB6C0]" style={quicksand}>
              You just read <b>{words.length} new words</b>. Let&rsquo;s lock them in — type what each one means.
              Miss one and it&rsquo;ll come right back around, so nothing slips through.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {words.map((w) => (
                <span
                  key={w.id}
                  className="rounded-full bg-[#F1F8E2] dark:bg-[#16260E] border border-[#CDE8B0] dark:border-[#2C4A1A] px-4 py-1.5 text-[17px] font-bold text-[#3E7A2E] dark:text-[#A8E06C]"
                  style={quicksand}
                >
                  {w.thai}
                </span>
              ))}
            </div>
            <button
              onClick={() => setSubPhase("quiz")}
              className="mt-9 inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              Start review <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ─────────────────────────── summary ─────────────────────────── */
  if (subPhase === "summary") {
    // Every word is eventually correct by construction (that's the only way out of the
    // queue) — the meaningful number now is how many needed zero retries, i.e. were
    // right the very first time they were asked.
    const fullCorrect = words.filter((w) => results[w.id]?.meaningOk).length;
    const verdict =
      fullCorrect === words.length ? { icon: "🏆", title: "Perfect batch!" }
      : fullCorrect >= words.length / 2 ? { icon: "🎉", title: "Nicely done!" }
      : { icon: "🌱", title: "Keep at it!" };
    return (
      <Shell onBack={onBack} user={user}>
        <div className="mx-auto w-full max-w-[640px] px-5 pt-2 pb-16">
          <div
            className="flex items-center gap-5 rounded-[28px] bg-linear-to-r from-[#E4F3DC] to-[#DCEFF6] dark:from-[#15251A] dark:to-[#10222E] px-7 py-6"
            style={{ animation: "mmm-rise 0.5s ease both" }}
          >
            <span
              className="flex items-center justify-center w-14 h-14 shrink-0 rounded-2xl bg-white dark:bg-white/10 text-[28px] shadow-sm"
              style={{ animation: "mmm-pop 0.5s 0.15s cubic-bezier(.34,1.56,.64,1) both" }}
              aria-hidden="true"
            >
              {verdict.icon}
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[clamp(20px,2.6vw,26px)] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                {verdict.title}
              </h2>
              <p className="m-0 mt-1 text-[15px] text-[#4A5A64] dark:text-[#A9C4CE]" style={quicksand}>
                You nailed <b>{fullCorrect}</b> of {words.length} words on the first try.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            {words.map((w, i) => {
              const r = results[w.id] ?? { meaningOk: false };
              const tries = attempts[w.id] ?? 1;
              return (
                <div
                  key={w.id}
                  className="flex items-center gap-3 rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-3.5"
                  style={{ animation: `mmm-rise 0.4s ${i * 0.06}s ease both` }}
                >
                  <span className="text-[24px] font-black text-[#1B2A3A] dark:text-[#EAF2FC] shrink-0" style={nunito}>{w.thai}</span>
                  <span className="text-[15px] text-[#5A6A70] dark:text-[#9FB6C0] truncate" style={quicksand}>{w.en}</span>
                  {tries > 1 && (
                    <span className="shrink-0 text-[12px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                      took {tries} tries
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-2 shrink-0">
                    <Mark ok={r.meaningOk} label="Meaning" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-9 flex justify-center">
            <button
              onClick={onDone}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              Continue <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ─────────────────────────── quiz ─────────────────────────── */
  // Transient — the one render between the queue emptying and the effect above
  // flipping subPhase to "summary".
  if (!word) return null;

  return (
    <Shell onBack={onBack} user={user}>
      {/* progress — a chip per word rather than a linear dot trail, since a word can
          step backward (requeued) instead of only ever advancing */}
      <div className="flex flex-col items-center gap-2.5 pb-4">
        <span className="text-[12px] font-black uppercase tracking-[0.14em] text-[#8A94A0] dark:text-[#7A8CA0]" style={nunito}>
          {words.length - queue.length} of {words.length} words locked in
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-[560px]">
          {words.map((w) => {
            const isMastered = !queue.some((q) => q.id === w.id);
            const isCurrent = w.id === word.id;
            const wasRequeued = !isMastered && (attempts[w.id] ?? 0) > 0;
            let cls;
            if (isMastered) cls = "bg-[#EAF6E1] dark:bg-[#16260E] border-[#7BC74D] text-[#3E7A2E] dark:text-[#A8E06C]";
            else if (isCurrent) cls = "bg-[#1A202C] dark:bg-white border-[#1A202C] dark:border-white text-white dark:text-[#1A202C]";
            else if (wasRequeued) cls = "bg-[#FFF6E8] dark:bg-[#2A1E0C] border-[#F0C27A] dark:border-[#4A3618] text-[#8A6A2E] dark:text-[#E0B878]";
            else cls = "bg-white dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] text-[#5A6A70] dark:text-[#9FB6C0]";
            return (
              <span
                key={w.id}
                className={`rounded-full border px-3.5 py-1 text-[14px] font-bold transition-colors duration-300 ${cls}`}
                style={quicksand}
                title={isMastered ? "Locked in" : isCurrent ? "Up now" : wasRequeued ? "Coming back around" : undefined}
              >
                {isMastered && <span aria-hidden="true">✓ </span>}
                {w.thai}
              </span>
            );
          })}
        </div>
      </div>

      <div key={`${word.id}-${attemptNumber}`} className="mx-auto w-full max-w-[640px] px-5 pb-16" style={{ animation: "mmm-rise 0.4s ease both" }}>
        {/* word */}
        <div className="flex flex-col items-center justify-center rounded-[28px] bg-[#F1F8E2] dark:bg-[#12240C] border border-[#DCEFC4] dark:border-[#24401A] px-6 py-12">
          <span className="text-[clamp(48px,9vw,68px)] font-black leading-none text-[#1B2A3A] dark:text-[#EAF2FC]" style={nunito}>
            {word.thai}
          </span>
        </div>

        {/* meaning */}
        <h3 className="mt-8 mb-3 text-[17px] font-black text-[#1B2A3A] dark:text-[#F0F6FC]" style={nunito}>
          What does it mean?
        </h3>
        <input
          autoFocus
          value={meaning}
          readOnly={checked}
          onChange={(e) => setMeaning(e.target.value)}
          placeholder="Type the meaning in English…"
          className={`w-full rounded-2xl border-2 bg-[#F7F9FA] dark:bg-[#0F1E35] outline-none transition-colors px-5 py-3.5 text-[17px] text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#A5B0BC] dark:placeholder:text-[#5E7290] ${
            !checked ? "border-[#E2E8F0] dark:border-[#243A56] focus:border-[#7BC74D]"
            : meaningOkNow ? "border-[#7BC74D]"
            : "border-[#F06A6A]"
          }`}
          style={quicksand}
        />
        {!checked ? (
          <p className="mt-2.5 text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
            Press Enter to check your answer.
          </p>
        ) : (
          <>
            {meaningOkNow ? (
              <p className="mt-2.5 text-[13px] font-bold text-[#3E7A2E] dark:text-[#A8E06C]" style={quicksand}>
                Nice — that&rsquo;s “{word.en}”.
                {match === "typo" && <> Watch the spelling: <b>{closestAnswer(meaning, acceptedMeanings(word))}</b>.</>}
              </p>
            ) : (
              <p className="mt-2.5 text-[13px] font-bold text-[#C23B3B] dark:text-[#F0A0A0]" style={quicksand}>
                Accepted answers: {acceptedMeanings(word).join(", ")}
              </p>
            )}
            {fullyCorrectNow ? (
              <p className="mt-1 text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                Word locked in! Press Enter for the next one.
              </p>
            ) : (
              <p className="mt-1 text-[13px] font-bold text-[#B8791E] dark:text-[#F0C36B]" style={quicksand}>
                We&rsquo;ll bring this one back around so you can nail it — press Enter to continue.
              </p>
            )}
          </>
        )}

        {/* action */}
        <div className="mt-8 flex justify-center">
          {!checked ? (
            <button
              onClick={check}
              disabled={!canCheck}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#4E9A46] dark:bg-[#7BC74D] text-white dark:text-[#0A1424] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(78,154,70,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              style={nunito}
            >
              Check
            </button>
          ) : (
            <button
              onClick={next}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              {willFinishQueue ? "See results" : "Next"} <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* ─────────────────────────── shared shell ─────────────────────────── */
function Shell({ onBack, user, children }) {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-white dark:bg-[#0A1424] transition-colors duration-300" style={quicksand}>
      <header className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 bg-transparent border-none cursor-pointer text-[15px] font-extrabold text-[#2D3748] dark:text-[#E8F0F8] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
          style={nunito}
        >
          <HomeIcon className="w-5 h-5" />
          Back
        </button>
        <h1 className="m-0 text-[19px] text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>
          Vocabulary <span className="font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>Review</span>
        </h1>
        <div
          className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E2E8F0] dark:border-[#243A56] bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[17px] font-black shrink-0"
          style={nunito}
        >
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
      </header>
      {children}
    </div>
  );
}

function Mark({ ok, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
        ok
          ? "bg-[#EAF6E1] dark:bg-[#16260E] text-[#3E7A2E] dark:text-[#A8E06C]"
          : "bg-[#FDECEC] dark:bg-[#2E1416] text-[#C23B3B] dark:text-[#F0A0A0]"
      }`}
      style={quicksand}
    >
      <span aria-hidden="true">{ok ? "✓" : "✗"}</span> {label}
    </span>
  );
}

/* ─────────────────────────── icons / glyphs ─────────────────────────── */
function HomeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 11.5 12 4l8 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10v9h12v-9" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 19v-5h4v5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
