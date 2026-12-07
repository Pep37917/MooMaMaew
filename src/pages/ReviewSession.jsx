import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUndo } from "../context/UndoContext.jsx";
import { TONES, TONE_BY_ID, shuffle } from "../utils/tones.js";
import { acceptedMeanings, tagLabels } from "../data/words.js";
import { api, submissionId } from "../api/client.js";
import { useApi } from "../api/hooks.js";
import {
  addSynonym, hasEntry, removeSynonym, saveNote as saveNoteApi, listDictionaries, setMyDictionaries, patchWord, toWord,
} from "../api/words.js";
import LoadState from "../components/LoadState.jsx";
import DictionaryPage from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// Today's review queue: every word due now (GET /api/reviews/next).

const normalize = (s) => s.trim().toLowerCase().replace(/[.!?]+$/, "");

export default function ReviewSession(props) {
  const { data, error, reload } = useApi(() => api.get("/reviews/next").then((r) => r.words.map(toWord)), []);
  if (!data) return <LoadState error={error} onRetry={reload} onBack={props.onBack} label="Loading your reviews…" />;
  if (data.length === 0) return <NothingDue onBack={props.onBack} />;
  return <Session {...props} words={data} />;
}

function NothingDue({ onBack }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-white dark:bg-[#0A1424]" style={quicksand}>
      <span className="text-[48px]" aria-hidden="true">🌅</span>
      <p className="m-0 text-[22px] font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>No reviews due</p>
      <p className="m-0 text-[15px] text-[#7A8696] dark:text-[#8AA6C4]">Learn a few new words, or come back later when some are due.</p>
      <button onClick={onBack} className="rounded-full bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-6 py-2.5 text-[14px] font-bold border-none cursor-pointer" style={nunito}>Back</button>
    </div>
  );
}

function Session({ words: WORDS, onBack, onOpenWord = (id) => console.log(`→ dictionary: ${id}`), onReviewedOne = () => {} }) {
  const { user } = useAuth();
  const [syncError, setSyncError] = useState(null);
  const [dictId, setDictId] = useState(null);

  // Queue, not an index: a word the user misses goes to the *back* instead of being
  // dropped, so the session only ends once every word has been answered correctly.
  const [queue, setQueue] = useState(WORDS);
  const [results, setResults] = useState({});  // id → first-attempt correctness (scoring)
  const [attempts, setAttempts] = useState({}); // id → how many times it's been asked
  const word = queue[0];
  const attemptNumber = word ? (attempts[word.id] ?? 0) + 1 : 1;

  // Only the *first* answer for a word counts — toward the score, and toward the
  // dashboard's remaining-reviews tally (a requeued word isn't a new review).
  const recordAnswer = (isCorrect) => {
    setResults((r) => (word.id in r ? r : { ...r, [word.id]: isCorrect }));
    if (!(word.id in results)) onReviewedOne();
  };

  // Undoing a submission un-records it too, so the resubmitted answer is the one scored.
  const forgetAnswer = () => setResults(({ [word.id]: _dropped, ...rest }) => rest);

  // The answer goes to the server only when the learner moves on, i.e. after the
  // undo window — the server re-grades it and, for the first answer while the word
  // is due, moves its review schedule. A requeued attempt is logged but not counted.
  const advance = (wasCorrect, answer) => {
    api.post("/answers", { submissionId: submissionId(), word: word.id, kind: "meaning", ...answer }).then(
      (r) => { patchWord(word.id, { pct: r.pct }); },
      (err) => { if (err.code !== "duplicate_submission") setSyncError(`Couldn't save your answer for “${word.thai}”: ${err.message}`); },
    );
    setAttempts((a) => ({ ...a, [word.id]: (a[word.id] ?? 0) + 1 }));
    setQueue((q) => (wasCorrect ? q.slice(1) : [...q.slice(1), word]));
  };

  // Clicking a valid word-composition tile opens its dictionary subpage. The review is
  // hidden (not unmounted) while it's open so the answered/revealed state is preserved
  // when its Back returns here.
  return (
    <>
    <div
      className={`relative min-h-screen overflow-hidden bg-white dark:bg-[#0A1424] transition-colors duration-300 ${dictId ? "hidden" : ""}`}
      style={quicksand}
    >
      {/* ── top bar ── */}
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

      {syncError && (
        <div role="alert" className="relative z-10 mx-auto mb-4 max-w-[640px] rounded-xl bg-[#FFF5F5] dark:bg-[#2A1512] border border-[#FED7D7] dark:border-[#6A2A28] px-4 py-2.5 text-[13px] font-semibold text-[#C53030] dark:text-[#FC8181] flex items-center justify-between gap-3">
          <span>{syncError}</span>
          <button onClick={() => setSyncError(null)} className="bg-transparent border-none cursor-pointer text-inherit font-black" aria-label="Dismiss">×</button>
        </div>
      )}

      {/* Per-word mastery chips. A word's queue position is no longer monotonic, so
          this shows state-per-word rather than "how far along" — green = answered
          correctly and gone, amber = missed and waiting to come back around. */}
      {word && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-6 pb-6">
          {WORDS.map((w) => {
            const isMastered = !queue.some((q) => q.id === w.id);
            const isCurrent = w.id === word.id;
            const wasRequeued = !isMastered && (attempts[w.id] ?? 0) > 0;
            const cls = isMastered
              ? "bg-[#EBF7DC] dark:bg-[#16260E] border-[#8FD46A] dark:border-[#3A6A2A] text-[#2E6A22] dark:text-[#A8E06C]"
              : isCurrent
              ? "bg-[#1A202C] dark:bg-white border-[#1A202C] dark:border-white text-white dark:text-[#1A202C]"
              : wasRequeued
              ? "bg-[#FCECEA] dark:bg-[#2A1512] border-[#F0A79F] dark:border-[#6A2A28] text-[#A33530] dark:text-[#F0A79F]"
              : "bg-white dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] text-[#7A8696] dark:text-[#8AA6C4]";
            return (
              <span
                key={w.id}
                title={isMastered ? "Answered correctly" : isCurrent ? "Up now" : wasRequeued ? "Coming back around" : undefined}
                className={`rounded-full border px-3.5 py-1 text-[14px] font-bold transition-colors duration-300 ${cls}`}
                style={quicksand}
              >
                {isMastered && <span aria-hidden="true">✓ </span>}
                {w.thai}
              </span>
            );
          })}
        </div>
      )}

      {word ? (
        /* key on word id + attempt → answer/reveal/customization state resets on Next,
           and a requeued word comes back as a clean slate rather than pre-answered */
        <ReviewCard
          key={`${word.id}-${attemptNumber}`}
          word={word}
          onOpenWord={onOpenWord}
          onOpenComposition={setDictId}
          isLastInQueue={queue.length === 1}
          onAnswered={recordAnswer}
          onUndoAnswer={forgetAnswer}
          onNext={advance}
        />
      ) : (
        <SessionSummary words={WORDS} results={results} attempts={attempts} onBack={onBack} />
      )}
    </div>

    {dictId && <DictionaryPage entryId={dictId} onBack={() => setDictId(null)} onBackToDashboard={onBack} />}
    </>
  );
}

function ReviewCard({ word, onOpenWord, onOpenComposition, isLastInQueue, onAnswered, onUndoAnswer, onNext }) {
  const [value, setValue] = useState("");
  const [tone, setTone] = useState(null);
  const [checked, setChecked] = useState(false);
  const { pushUndo, discardUndo } = useUndo();

  // Fresh distractors per word (this component remounts on Next, see the parent's
  // key={`${word.id}-${attemptNumber}`}, so a plain mount-time memo is enough — no
  // need to key off an attempt counter the way a persistent component would).
  const options = useMemo(() => {
    const distractors = shuffle(TONES.filter((t) => t.id !== word.tone)).slice(0, 2);
    return shuffle([TONE_BY_ID[word.tone], ...distractors]);
  }, [word]);

  // This ReviewCard remounts (fresh key={word.id}-attempt) on "Next word" — if its
  // submit-undo entry is still on the stack when that happens, drop it, since
  // reversing checked/tone/value on a dead instance would be a silent no-op.
  const pendingUndoId = useRef(null);
  useEffect(() => () => discardUndo(pendingUndoId.current), [discardUndo]);

  const canCheck = value.trim().length > 0 && tone != null;
  const toneOkNow = tone === word.tone;
  const meaningOkNow = acceptedMeanings(word).includes(normalize(value));
  const correct = toneOkNow && meaningOkNow;

  const submit = (e) => {
    e.preventDefault();
    if (!canCheck || checked) return;
    pendingUndoId.current = pushUndo({
      label: "Answer submission",
      // value/tone stay — still there to edit/resubmit; onUndoAnswer drops the
      // recorded result so the resubmission is the one that counts toward scoring
      undo: () => { setChecked(false); onUndoAnswer(); },
    });
    setChecked(true);
    onAnswered(correct);
  };

  // 1–3 picks a tone option (only while the meaning input isn't focused, so digits
  // meant for the answer still type normally). Enter checks the answer, then advances
  // to the next word — handled here explicitly rather than relying on the form's
  // native submit-on-Enter, which doesn't fire consistently once focus can land
  // somewhere other than the input (or in some embedded/automated environments at
  // all); submit() itself no-ops once checked, so this can't double-fire.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        checked ? onNext(correct, { meaning: value, tone }) : submit(e);
        return;
      }
      if (checked || document.activeElement?.tagName === "INPUT") return;
      if (/^[1-9]$/.test(e.key)) {
        const n = Number(e.key);
        if (n >= 1 && n <= options.length) {
          e.preventDefault();
          setTone(options[n - 1].id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [checked, options, correct, onNext, submit, value, tone]);

  return (
    <>
      {/* ── hero: the prompt word + (once checked) pronunciation ── */}
      <section className="relative bg-gradient-to-b from-[#DCEFA2] to-[#E9F5CC] dark:from-[#1A2A12] dark:to-[#15230E] transition-colors duration-300 px-6 py-12 lg:py-14">
        <div className="flex items-center justify-center gap-4">
          <span className="text-[clamp(52px,9vw,84px)] font-black leading-none text-[#1B2A12] dark:text-[#EAF5CC]" style={nunito}>
            {word.thai}
          </span>
          {checked && (
            <button
              aria-label="Play pronunciation"
              title="Play pronunciation"
              className="flex items-center justify-center w-11 h-11 rounded-full bg-white/70 dark:bg-white/10 text-[#3E7A2E] dark:text-[#A8E06C] border-none cursor-pointer hover:bg-white transition-colors shrink-0"
              style={{ animation: "mmm-pop 0.4s cubic-bezier(.34,1.56,.64,1) both" }}
            >
              <SpeakerIcon className="w-6 h-6" />
            </button>
          )}
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-[1180px] px-6 lg:px-10 pt-8 pb-16">
        {/* ── answer box: tone + meaning together, one Check ── */}
        {!checked ? (
          <form onSubmit={submit} className="mx-auto max-w-[520px]">
            <div className="mb-2 flex items-baseline justify-center gap-2">
              <h3 className="m-0 text-[17px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                Which tone is this?
              </h3>
              <span className="text-[12px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                tap, or press 1–{options.length}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 mb-7">
              {options.map((t, i) => {
                const selected = tone === t.id;
                const cls = selected
                  ? "bg-[#F1F8E2] dark:bg-[#16260E] border-[#7BC74D] text-[#3E7A2E] dark:text-[#A8E06C]"
                  : "bg-white dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] text-[#5A6A70] dark:text-[#9FB6C0] hover:border-[#B7DE92] dark:hover:border-[#3C5A2A]";
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTone(t.id)}
                    aria-pressed={selected}
                    aria-label={`${i + 1}: ${t.label} tone`}
                    className={`relative flex items-center justify-center rounded-2xl border-2 px-1 py-6 cursor-pointer transition-colors duration-150 ${cls}`}
                  >
                    <span aria-hidden="true" className="absolute top-2 left-2.5 text-[13px] font-black leading-none opacity-70" style={nunito}>
                      {i + 1}
                    </span>
                    <SpeakerIcon className="w-6 h-6" />
                  </button>
                );
              })}
            </div>

            <h3 className="mb-2 text-center text-[17px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              What does it mean?
            </h3>
            <div className="flex items-stretch gap-3 rounded-2xl border-2 border-[#B9D98A] dark:border-[#3A5A2A] bg-[#F1F8E2] dark:bg-[#14210D] overflow-hidden focus-within:border-[#7BC74D] transition-colors">
              <input
                autoFocus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Type what this word means…"
                className="flex-1 bg-transparent border-none outline-none px-6 py-4 text-[17px] text-center text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#9AAE7C] dark:placeholder:text-[#5E7A4A]"
                style={quicksand}
              />
              <button
                type="submit"
                disabled={!canCheck}
                className="shrink-0 px-6 my-2 mr-2 rounded-xl bg-[#4E9A46] disabled:bg-[#B9C9A8] text-white text-[15px] font-extrabold cursor-pointer disabled:cursor-not-allowed border-none transition-colors hover:bg-[#3E7A2E]"
                style={nunito}
              >
                Check
              </button>
            </div>
            <p className="mt-2.5 text-center text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              Press Enter to check your answer.
            </p>
          </form>
        ) : (
          <div className="mx-auto max-w-[520px]" style={{ animation: "mmm-rise 0.4s ease both" }}>
            {!toneOkNow && (
              <p className="mb-2 text-center text-[13px] font-bold text-[#C23B3B] dark:text-[#F0A0A0]" style={quicksand}>
                Correct tone: {TONE_BY_ID[word.tone].label} ({TONE_BY_ID[word.tone].thai})
              </p>
            )}
            <div
              className={`flex items-center gap-3 rounded-2xl border-2 px-6 py-4 ${
                correct
                  ? "border-[#8FD46A] bg-[#EBF7DC] dark:border-[#3A6A2A] dark:bg-[#16260E]"
                  : "border-[#F0A79F] bg-[#FCECEA] dark:border-[#6A2A28] dark:bg-[#2A1512]"
              }`}
            >
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 text-white ${correct ? "bg-[#4E9A46]" : "bg-[#D9534F]"}`}
              >
                {correct ? <CheckIcon className="w-5 h-5" /> : <CrossIcon className="w-4 h-4" />}
              </span>
              <div className="min-w-0">
                <p className={`m-0 text-[15px] font-extrabold ${correct ? "text-[#2E6A22] dark:text-[#A8E06C]" : "text-[#A33530] dark:text-[#F0A79F]"}`} style={nunito}>
                  {correct ? "Correct!" : "Not quite —"}
                  <span className="font-bold" style={quicksand}>
                    {" "}you wrote “{value.trim()}”.
                  </span>
                </p>
                {!meaningOkNow && (
                  <p className="m-0 text-[14px] text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                    The answer is <span className="font-bold text-[#2D3748] dark:text-[#E8F0F8]">{word.definition}</span>.
                  </p>
                )}
                {!correct && (
                  <p className="m-0 mt-1 text-[14px] font-bold text-[#A33530] dark:text-[#F0A79F]" style={quicksand}>
                    We&rsquo;ll bring this one back around so you can nail it.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── reveal: everything below appears only after checking ── */}
        {checked && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-10 mt-10" style={{ animation: "mmm-rise 0.5s 0.1s ease both" }}>
            <MeaningColumn word={word} onOpenWord={onOpenWord} />
            <SideColumn word={word} onOpenWord={onOpenWord} onOpenComposition={onOpenComposition} />
          </div>
        )}

        {/* ── next ── */}
        {checked && (
          <div className="flex justify-center mt-12" style={{ animation: "mmm-rise 0.5s 0.25s ease both" }}>
            <button
              onClick={() => onNext(correct, { meaning: value, tone })}
              className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
              style={nunito}
            >
              {isLastInQueue && correct ? "See results" : "Next word"} <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ─────────────────────────── session summary ─────────────────────────── */
// Reached once the queue drains — by construction every word is correct by then, so
// the score that means anything is how many landed on the *first* try.
function SessionSummary({ words, results, attempts, onBack }) {
  const firstTry = words.filter((w) => results[w.id]).length;
  const verdict =
    firstTry === words.length ? { emoji: "🏆", title: "Flawless run!" }
    : firstTry >= words.length / 2 ? { emoji: "🎉", title: "Nicely done!" }
    : { emoji: "🌱", title: "Good grind — that's how it sticks." };

  return (
    <div className="relative z-10 min-h-[calc(100vh-96px)] flex flex-col items-center justify-center mx-auto max-w-[620px] w-full px-6 py-14 text-center" style={{ animation: "mmm-rise 0.45s ease both" }}>
      <div className="text-[54px] leading-none" aria-hidden="true">{verdict.emoji}</div>
      <h2 className="mt-3 mb-2 text-[28px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
        {verdict.title}
      </h2>
      <p className="m-0 mb-7 text-[16px] text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
        You nailed <span className="font-bold text-[#2D3748] dark:text-[#E8F0F8]">{firstTry}</span> of {words.length} words on the first try.
      </p>

      <div className="w-full flex flex-col gap-2.5 text-left">
        {words.map((w) => {
          const ok = !!results[w.id];
          const tries = attempts[w.id] ?? 1;
          return (
            <div
              key={w.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-[#E2E8F0] dark:border-[#243A56] bg-[#F8FAFC] dark:bg-[#0F1E35] px-4 py-3"
            >
              <span className="text-[19px] font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>{w.thai}</span>
              <span className="text-[15px] text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>{w.definition}</span>
              {tries > 1 && (
                <span className="text-[13px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                  took {tries} tries
                </span>
              )}
              <span
                className={`ml-auto flex items-center gap-1.5 text-[13px] font-extrabold ${ok ? "text-[#2E6A22] dark:text-[#A8E06C]" : "text-[#A33530] dark:text-[#F0A79F]"}`}
                style={quicksand}
              >
                <span className={`flex items-center justify-center w-5 h-5 rounded-full text-white shrink-0 ${ok ? "bg-[#4E9A46]" : "bg-[#D9534F]"}`}>
                  {ok ? <CheckIcon className="w-3.5 h-3.5" /> : <CrossIcon className="w-3 h-3" />}
                </span>
                {ok ? "First try" : "Relearned"}
              </span>
            </div>
          );
        })}
      </div>

      <button
        onClick={onBack}
        className="mt-9 inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
        style={nunito}
      >
        Done <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

/* ─────────────────────────── left column ─────────────────────────── */
function MeaningColumn({ word, onOpenWord }) {
  const [userSyns, setUserSyns] = useState(word.userSyns);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  // Optimistic, rolled back if the server refuses.
  const saveSyns = (optimistic, request) => {
    const before = userSyns;
    setUserSyns(optimistic);
    request.then(setUserSyns, () => setUserSyns(before));
  };
  const addSyn = (e) => {
    e.preventDefault();
    const v = draft.trim();
    if (v && !userSyns.includes(v)) saveSyns([...userSyns, v], addSynonym(word.id, v));
    setDraft("");
    setAdding(false);
  };

  return (
    <section>
      <h2 className="m-0 pb-2 text-[24px] font-black text-[#1A202C] dark:text-[#F0F6FC] border-b-2 border-[#EDEFF2] dark:border-[#1E3050]" style={nunito}>
        Meaning
      </h2>

      <div className="mt-5 flex flex-col gap-5">
        <Row label="Definition">
          <span className="text-[18px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.definition}</span>
        </Row>

        <div className="flex flex-wrap gap-2">
          {tagLabels(word).map((t) => (
            <span key={t} className="rounded-full bg-[#8A94A8] dark:bg-white/10 px-3.5 py-1 text-[13px] font-bold text-white dark:text-[#D6E2F0]" style={quicksand}>
              {t}
            </span>
          ))}
        </div>

        <Row label="Thai Alternative">
          <span className="flex flex-wrap gap-x-2 gap-y-1 items-baseline">
            {word.thaiAlt.map((a) => (
              <button
                key={a.thai}
                onClick={() => onOpenWord(a.thai)}
                title={`Open “${a.thai}” in a dictionary`}
                className="bg-transparent border-none cursor-pointer p-0 text-[17px] font-bold text-[#3E7A2E] dark:text-[#A8E06C] underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid"
                style={quicksand}
              >
                {a.thai}
              </button>
            ))}
            <span className="text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              (tap to open in a dictionary)
            </span>
          </span>
        </Row>

        <Row label="Alternative">
          <span className="text-[16px] text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>
            {word.engAlt.join(", ")}
          </span>
        </Row>

        <Row label="User Synonyms">
          <div className="flex flex-wrap items-center gap-2">
            {userSyns.map((s) => (
              <span key={s} className="group inline-flex items-center gap-1.5 rounded-full bg-[#EDEFF2] dark:bg-white/10 pl-3 pr-2 py-1 text-[14px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>
                {s}
                <button
                  onClick={() => saveSyns(userSyns.filter((x) => x !== s), removeSynonym(word.id, s))}
                  aria-label={`Remove ${s}`}
                  className="flex items-center justify-center w-4 h-4 rounded-full bg-black/10 dark:bg-white/20 text-[#5A6A70] dark:text-[#C4D2E0] border-none cursor-pointer hover:bg-[#D9534F] hover:text-white transition-colors text-[11px] leading-none"
                >
                  ×
                </button>
              </span>
            ))}

            {adding ? (
              <form onSubmit={addSyn} className="inline-flex">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={addSyn}
                  placeholder="synonym…"
                  className="w-28 rounded-full bg-white dark:bg-[#0F1E35] border border-[#B9D98A] dark:border-[#3A5A2A] outline-none px-3 py-1 text-[14px] text-[#2D3748] dark:text-[#E8F0F8]"
                  style={quicksand}
                />
              </form>
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#4A5568] dark:bg-[#243A56] px-3 py-1 text-[13px] font-bold text-white border-none cursor-pointer hover:bg-[#2D3748] transition-colors"
                style={quicksand}
              >
                + Synonyms
              </button>
            )}
          </div>
        </Row>

        <div>
          <h3 className="m-0 mb-1.5 text-[17px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Example</h3>
          <p className="m-0 text-[17px] text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{word.examples[0].thai}</p>
          <p className="m-0 mt-0.5 text-[15px] italic text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>{word.examples[0].en}</p>
        </div>
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-[16px] font-black italic text-[#1A202C] dark:text-[#F0F6FC] shrink-0" style={nunito}>{label}</span>
      {children}
    </div>
  );
}

/* ─────────────────────────── right column ─────────────────────────── */
function SideColumn({ word, onOpenComposition }) {
  // The learner's dictionaries apply to every word (PUT /me/dictionaries), so
  // adding one here adds it everywhere. The catalogue comes from GET /dictionaries.
  const [dicts, setDicts] = useState(word.dictionaries);
  const [managing, setManaging] = useState(false);
  const [catalogue, setCatalogue] = useState(null);
  useEffect(() => {
    if (managing && !catalogue) listDictionaries().then(setCatalogue, () => setCatalogue([]));
  }, [managing, catalogue]);
  const available = (catalogue ?? []).filter((c) => !dicts.some((d) => d.id === c.id));

  const [note, setNote] = useState(word.note);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(word.note || "");
  const [sideError, setSideError] = useState("");

  const saveDicts = (next) => {
    const before = dicts;
    setDicts(next);
    setSideError("");
    setMyDictionaries(next.map((d) => d.id)).then(
      (mine) => {
        // keep each chip's ready-made URL for this word
        const withUrls = mine.map((m) => ({ ...m, url: m.urlTemplate.replace("{thai}", encodeURIComponent(word.thai)) }));
        setDicts(withUrls);
        patchWord(word.id, { dictionaries: withUrls });
      },
      (err) => { setDicts(before); setSideError(err.message); },
    );
  };

  const addDict = (id) => {
    const pick = available.find((c) => c.id === id);
    if (pick) saveDicts([...dicts, pick]);
  };

  const saveNote = () => {
    const before = note;
    const text = noteDraft.trim();
    setNote(text || null);
    setEditingNote(false);
    setSideError("");
    saveNoteApi(word.id, text).then(setNote, (err) => { setNote(before); setSideError(err.message); });
  };

  return (
    <aside className="flex flex-col gap-7">
      {/* dictionaries */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="m-0 text-[20px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Dictionaries</h3>
          <button
            onClick={() => setManaging((m) => !m)}
            className="bg-transparent border-none cursor-pointer text-[14px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
            style={quicksand}
          >
            {managing ? "Done" : "Manage ›"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {dicts.map((d) => (
            <span key={d.id} className="relative group">
              <button
                onClick={() => d.url && window.open(d.url, "_blank", "noopener,noreferrer")}
                disabled={managing}
                className="flex items-center gap-2 rounded-xl bg-[#F0F3F6] dark:bg-[#0F1E35] px-3.5 py-2.5 border border-[#E2E8F0] dark:border-[#243A56] cursor-pointer hover:border-[#7BC74D] transition-colors disabled:cursor-default"
              >
                <DictIcon kind={d.kind} className="w-4.5 h-4.5" />
                <span className="text-[13px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{d.name}</span>
              </button>
              {managing && (
                <button
                  onClick={() => saveDicts(dicts.filter((x) => x.id !== d.id))}
                  aria-label={`Remove ${d.name}`}
                  className="absolute -top-2 -right-2 flex items-center justify-center w-5 h-5 rounded-full bg-[#D9534F] text-white border-2 border-white dark:border-[#0A1424] cursor-pointer text-[11px] leading-none"
                >
                  ×
                </button>
              )}
            </span>
          ))}

          {managing ? (
            available.length > 0 && (
            <select
              autoFocus
              value=""
              onChange={(e) => addDict(e.target.value)}
              aria-label="Add dictionary"
              className="w-40 rounded-xl bg-white dark:bg-[#0F1E35] border border-dashed border-[#B9C4D2] dark:border-[#3A5A7A] outline-none px-3 py-2.5 text-[13px] text-[#2D3748] dark:text-[#E8F0F8]"
              style={quicksand}
            >
              <option value="">Add dictionary…</option>
              {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            )
          ) : (
            <button
              onClick={() => setManaging(true)}
              aria-label="Add dictionary"
              className="flex items-center justify-center w-11 rounded-xl border border-dashed border-[#B9C4D2] dark:border-[#3A5A7A] text-[#7A8696] dark:text-[#8AA6C4] cursor-pointer hover:border-[#7BC74D] hover:text-[#3E7A2E] transition-colors text-[20px] font-bold bg-transparent"
            >
              +
            </button>
          )}
        </div>
      </div>

      {sideError && <p role="alert" className="m-0 -mt-4 text-[13px] font-semibold text-[#C53030] dark:text-[#FC8181]">{sideError}</p>}

      {/* note */}
      <div>
        <h3 className="m-0 mb-3 text-[20px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Note</h3>
        {editingNote ? (
          <div>
            <textarea
              autoFocus
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={3}
              placeholder="Write a note to remember this word…"
              className="w-full rounded-2xl bg-white dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] outline-none focus:border-[#7BC74D] px-4 py-3 text-[14px] text-[#2D3748] dark:text-[#E8F0F8] resize-none"
              style={quicksand}
            />
            <div className="flex gap-2 mt-2">
              <button onClick={saveNote} className="rounded-lg bg-[#4E9A46] text-white px-4 py-2 text-[13px] font-bold border-none cursor-pointer hover:bg-[#3E7A2E] transition-colors" style={quicksand}>Save</button>
              <button onClick={() => setEditingNote(false)} className="rounded-lg bg-transparent text-[#7A8696] dark:text-[#8AA6C4] px-4 py-2 text-[13px] font-bold border-none cursor-pointer" style={quicksand}>Cancel</button>
            </div>
          </div>
        ) : note ? (
          <button
            onClick={() => { setNoteDraft(note); setEditingNote(true); }}
            className="w-full text-left rounded-2xl bg-[#FFF9E6] dark:bg-[#2A2410] border border-[#F0E4B0] dark:border-[#4A3F1A] px-4 py-3 cursor-pointer hover:border-[#E0C860] transition-colors"
          >
            <p className="m-0 text-[14px] text-[#5A4A20] dark:text-[#E0D5A8]" style={quicksand}>{note}</p>
          </button>
        ) : (
          <button
            onClick={() => { setNoteDraft(""); setEditingNote(true); }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4A5568] dark:bg-[#243A56] px-4 py-2.5 text-[14px] font-bold text-white border-none cursor-pointer hover:bg-[#2D3748] transition-colors"
            style={quicksand}
          >
            <span className="text-[16px] leading-none">+</span> Add Note
          </button>
        )}
      </div>

      {/* word composition — only when the word is built from multiple parts */}
      {word.compositions.length > 0 && (
        <div>
          <h3 className="m-0 mb-3 text-[20px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>Word composition</h3>
          <div className="flex flex-wrap gap-3">
            {word.compositions.map((c) => {
              // Only parts with a dictionary entry are "valid" and open the dictionary subpage.
              const valid = hasEntry(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => valid && onOpenComposition(c.id)}
                  disabled={!valid}
                  title={valid ? `Open “${c.thai}” in the dictionary` : `No dictionary entry for “${c.thai}” yet`}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl bg-[#F0F3F6] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-4 transition-all duration-200 ${
                    valid
                      ? "cursor-pointer hover:-translate-y-1 hover:shadow-[0_8px_20px_rgba(0,0,0,0.1)] hover:border-[#7BC74D]"
                      : "opacity-50 cursor-not-allowed"
                  }`}
                >
                  <span className="text-[26px] font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>{c.thai}</span>
                  <span className="text-[13px] font-bold text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>{c.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}

/* ─────────────────────────── icons ─────────────────────────── */
function HomeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 11.5 12 4l8 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10v9h12v-9" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 19v-5h4v5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function SpeakerIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 12.5 10 17.5 19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CrossIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function DictIcon({ kind, className }) {
  if (kind === "google") {
    return (
      <svg viewBox="0 0 24 24" className={className}>
        <circle cx="12" cy="12" r="10" fill="#4285F4" />
        <path d="M7 8h6M10 8v8M8 15.5c3 0 5-2 5-4.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H17a2 2 0 0 1 2 2v14a1 1 0 0 0-1-1H6.5A1.5 1.5 0 0 1 5 16.5v-12Z" fill="#7BC74D" />
      <path d="M9 8h6M9 11h6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
