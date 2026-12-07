import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import DictionaryPage from "./DictionaryPage.jsx";
import { hasEntry } from "../api/words.js";
import { api, submissionId } from "../api/client.js";
import { useApi } from "../api/hooks.js";
import LoadState from "../components/LoadState.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// ── prompts come from GET /api/alt-reviews/next ──
// { id, imageUrl, art, required, words: [{ id, category, color, accepted: [{id, thai, en}] }],
//   solutions: [{thai, en}], tip, remaining }
// `art` keys into the inline SVG registry below until real images are uploaded (imageUrl).
// `required` is how many words the user must submit before moving on.
// Words are submitted one at a time (not a full sentence); whichever submitted word
// matches an accepted word gets tagged with that word type — unrecognized words still
// count toward `required`, there's just no tag/color for them.

// ── Thai Kedmanee keyboard layout ──
// Each key: code = physical KeyboardEvent.code, n = unshifted char, s = shifted char.
// `code` maps physical QWERTY key positions to Kedmanee, so typing on a real keyboard
// produces Thai even while the OS layout is English — see onKeyDown in SandboxCard.
const KEY_ROWS = [
  [
    { code: "Backquote", n: "_", s: "%" }, { code: "Digit1", n: "ๅ", s: "+" },
    { code: "Digit2", n: "/", s: "๑" },    { code: "Digit3", n: "-", s: "๒" },
    { code: "Digit4", n: "ภ", s: "๓" },    { code: "Digit5", n: "ถ", s: "๔" },
    { code: "Digit6", n: "ุ", s: "ู" },      { code: "Digit7", n: "ึ", s: "฿" },
    { code: "Digit8", n: "ค", s: "๕" },    { code: "Digit9", n: "ต", s: "๖" },
    { code: "Digit0", n: "จ", s: "๗" },    { code: "Minus", n: "ข", s: "๘" },
    { code: "Equal", n: "ช", s: "๙" },
  ],
  [
    { code: "KeyQ", n: "ๆ", s: "๐" },  { code: "KeyW", n: "ไ", s: "\"" },
    { code: "KeyE", n: "ำ", s: "ฎ" },  { code: "KeyR", n: "พ", s: "ฑ" },
    { code: "KeyT", n: "ะ", s: "ธ" },  { code: "KeyY", n: "ั", s: "ํ" },
    { code: "KeyU", n: "ี", s: "๊" },    { code: "KeyI", n: "ร", s: "ณ" },
    { code: "KeyO", n: "น", s: "ฯ" },  { code: "KeyP", n: "ย", s: "ญ" },
    { code: "BracketLeft", n: "บ", s: "ฐ" }, { code: "BracketRight", n: "ล", s: "," },
  ],
  [
    { code: "KeyA", n: "ฟ", s: "ฤ" }, { code: "KeyS", n: "ห", s: "ฆ" },
    { code: "KeyD", n: "ก", s: "ฏ" }, { code: "KeyF", n: "ด", s: "โ" },
    { code: "KeyG", n: "เ", s: "ฌ" }, { code: "KeyH", n: "้", s: "็" },
    { code: "KeyJ", n: "่", s: "๋" },   { code: "KeyK", n: "า", s: "ษ" },
    { code: "KeyL", n: "ส", s: "ศ" }, { code: "Semicolon", n: "ว", s: "ซ" },
    { code: "Quote", n: "ง", s: "." },
  ],
  [
    { code: "KeyZ", n: "ผ", s: "(" },  { code: "KeyX", n: "ป", s: ")" },
    { code: "KeyC", n: "แ", s: "ฉ" },  { code: "KeyV", n: "อ", s: "ฮ" },
    { code: "KeyB", n: "ิ", s: "ฺ" },    { code: "KeyN", n: "ื", s: "์" },
    { code: "KeyM", n: "ท", s: "?" },  { code: "Comma", n: "ม", s: "ฒ" },
    { code: "Period", n: "ใ", s: "ฬ" }, { code: "Slash", n: "ฝ", s: "ฦ" },
  ],
];

// physical-key lookup: KeyboardEvent.code → Kedmanee key
const CODE_MAP = Object.fromEntries(KEY_ROWS.flat().map((k) => [k.code, k]));

// Side spacers per row (flex values) — row 0's right edge is the backspace key and
// row 3's edges are the shift keys, so only the middle rows need fillers.
const ROW_SPACERS = [
  { l: 0,   r: 0 },
  { l: 0.6, r: 0.8 },
  { l: 0.9, r: 1.1 },
  { l: 0,   r: 0 },
];

// Combining marks (vowels/tones that attach to a consonant) are rendered alone on
// keycaps — the text shaper draws its own dotted-circle placeholder for lone marks,
// so no manual prefix is needed (U+25CC is missing from the app's fonts and renders
// as a box).
const keycap = (c) => c;

// Shared Thai virtual-keyboard behavior — Kedmanee remap, shift, caret-aware insertion,
// lit-key flash — driving a single external text field. Used by both the main word box
// (SandboxCard) and the "User Synonyms" popup keyboard on the results page (ResultView),
// so typing behaves identically in both places without duplicating this logic twice.
// `onEnter` fires on a bare Enter (no modifiers); the hook itself never submits anything.
function useThaiKeyboard({ value, onChange, inputRef, onEnter }) {
  const [litKey, setLitKey] = useState(null);
  const [shiftLock, setShiftLock] = useState(false); // sticky — tapped ⇧ on screen
  const [shiftHeld, setShiftHeld] = useState(false); // momentary — physical Shift held
  const flashTimer = useRef(null);
  const shifted = shiftLock || shiftHeld;

  // Briefly light up the on-screen key matching the character just typed/clicked.
  const flash = (ch) => {
    setLitKey(ch);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setLitKey(null), 350);
  };

  // Without this, navigating away mid-flash leaves a timer that fires setLitKey
  // on an unmounted component.
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // Insert at the caret (not append) so on-screen taps and physical keystrokes mix
  // cleanly even when the user moves the cursor mid-word. The caret position is
  // restored in an effect — setting it inline races React's re-render, which resets
  // the caret to the end when the controlled value changes.
  const caretRef = useRef(null);
  useEffect(() => {
    if (caretRef.current != null) {
      inputRef.current?.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  }, [value, inputRef]);

  const insertChar = (ch) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    caretRef.current = start + ch.length;
    onChange(value.slice(0, start) + ch + value.slice(end));
  };

  const backspace = () => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const from = start === end ? Math.max(0, start - 1) : start;
    caretRef.current = from;
    onChange(value.slice(0, from) + value.slice(end));
    flash("⌫");
  };

  const pressKey = (ch) => {
    insertChar(ch);
    flash(ch);
  };

  // Physical typing → Thai. If the OS layout already produces a Thai character, let
  // the native input handle it and just light the key. Otherwise remap the physical
  // key position (e.code) to its Kedmanee character, honoring Shift (held or locked).
  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      if (!e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); onEnter?.(); }
      return;
    }
    if (e.key === "Shift") { setShiftHeld(true); return; }
    if (e.key === "Backspace") { flash("⌫"); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return; // keep shortcuts (⌘A, ⌘R…) intact
    if (/[฀-๿]/.test(e.key)) { flash(e.key); return; }
    if (e.key === " ") { flash(" "); return; }
    const k = CODE_MAP[e.code];
    if (k) {
      e.preventDefault();
      pressKey(e.shiftKey || shiftLock ? k.s : k.n);
    }
  };

  const onKeyUp = (e) => {
    if (e.key === "Shift") setShiftHeld(false);
  };

  const keyboard = (
    <div className="rounded-2xl bg-[#EDEFF2] dark:bg-white/5 border border-[#E2E8F0] dark:border-[#243A56] p-2.5 flex flex-col gap-1.5">
      {KEY_ROWS.map((row, r) => (
        <div key={r} className="flex gap-1.5">
          {r === 3 ? (
            <ShiftKey active={shifted} onPress={() => setShiftLock((s) => !s)} />
          ) : (
            ROW_SPACERS[r].l > 0 && <Spacer flex={ROW_SPACERS[r].l} />
          )}
          {row.map((k) => (
            <Key
              key={k.code}
              lit={litKey === k.n || litKey === k.s}
              onPress={(e) => pressKey(shifted || e.shiftKey ? k.s : k.n)}
              label={keycap(shifted ? k.s : k.n)}
              shiftLabel={keycap(shifted ? k.n : k.s)}
            />
          ))}
          {r === 0 ? (
            <Key wide={1.4} lit={litKey === "⌫"} label="⌫" onPress={backspace} />
          ) : r === 3 ? (
            <ShiftKey active={shifted} onPress={() => setShiftLock((s) => !s)} />
          ) : (
            ROW_SPACERS[r].r > 0 && <Spacer flex={ROW_SPACERS[r].r} />
          )}
        </div>
      ))}
      {/* bottom row: space bar */}
      <div className="flex gap-1.5">
        <Spacer flex={2.2} />
        <Key wide={5.5} lit={litKey === " "} label="space" small onPress={() => pressKey(" ")} />
        <Spacer flex={2.2} />
      </div>
    </div>
  );

  return { onKeyDown, onKeyUp, keyboard };
}

export default function AlternativeReviewSession({ onBack, onNextReview = () => {} }) {
  const { user } = useAuth();
  const [dictId, setDictId] = useState(null);
  const [round, setRound] = useState(0); // bump → fetch the next prompt
  const { data: prompt, error, reload } = useApi(() => api.get("/alt-reviews/next"), [round]);
  // The server's count after the latest completion; until then, the prompt's own.
  const [completedRemaining, setCompletedRemaining] = useState(null);
  const remaining = completedRemaining ?? prompt?.remaining ?? null;
  const [saveError, setSaveError] = useState(null);
  // Once the user submits, the evaluation view takes over:
  // { words: [{id, thai, en, category, color}, …] } — every word submitted toward the
  // requirement, in order; recognized ones carry their word-type tag/color, free-typed
  // ones carry category: null. ResultView owns its own "User Synonyms" state
  // separately (see there) — added after the fact, so it's not part of this payload.
  const [result, setResult] = useState(null);

  // Results show at once; the server records the attempt (and updates each
  // word's alt-review accuracy) in the background.
  const complete = (res) => {
    setResult(res);
    setSaveError(null);
    api.post(`/alt-reviews/${encodeURIComponent(prompt.id)}/complete`, {
      submissionId: submissionId(),
      words: res.words.map((w) => w.thai),
    }).then((r) => setCompletedRemaining(r.remaining), (err) => setSaveError(err.message));
  };

  if (error?.code === "no_prompts") {
    return <LoadState error={{ message: "There are no alternative review prompts yet. Check back soon!", status: 404 }} onBack={onBack} />;
  }
  if (!prompt || (error && !result)) {
    return <LoadState error={error} onRetry={reload} onBack={onBack} label="Loading your prompt…" />;
  }

  // The review stays mounted (hidden) while a dictionary subpage is open, so the
  // submitted words survive the round-trip — same pattern as ReviewSession.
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
            Alternative <span className="font-black text-[#2D3748] dark:text-[#E8F0F8]" style={nunito}>Review</span>
          </h1>

          <div
            className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E2E8F0] dark:border-[#243A56] bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[17px] font-black shrink-0"
            style={nunito}
          >
            {user?.name?.[0]?.toUpperCase() || "U"}
          </div>
        </header>

        {/* live counter — ticks down as onNextReview fires, so progress is visible
            without leaving the session; same count Dashboard's Alternative Review card shows */}
        {remaining != null && (
          <div className="relative z-10 flex justify-center pb-5">
            <span
              className="inline-flex items-center rounded-full bg-[#F1F8E2] dark:bg-[#16260E] px-4 py-1.5 text-[13px] font-bold text-[#3E7A2E] dark:text-[#A8E06C]"
              style={quicksand}
            >
              {remaining} review{remaining === 1 ? "" : "s"} left
            </span>
          </div>
        )}

        {saveError && (
          <p role="alert" className="relative z-10 mx-auto mb-4 max-w-[640px] rounded-xl bg-[#FFF5F5] dark:bg-[#2A1512] px-4 py-2.5 text-center text-[13px] font-semibold text-[#C53030] dark:text-[#FC8181]">
            Couldn't save this review: {saveError}
          </p>
        )}

        {/* No going back to edit a submitted attempt — once results are in, the sandbox
            fully unmounts (not just hides), so "Next review" always opens a clean slate. */}
        {!result ? (
          <SandboxCard key={`${prompt.id}-${round}`} prompt={prompt} onOpenWord={setDictId} onComplete={complete} />
        ) : (
          <ResultView
            prompt={prompt}
            result={result}
            onOpenWord={setDictId}
            onNext={() => { setResult(null); setCompletedRemaining(null); setRound((r) => r + 1); onNextReview(); }}
          />
        )}
      </div>

      {dictId && <DictionaryPage entryId={dictId} onBack={() => setDictId(null)} onBackToDashboard={onBack} />}
    </>
  );
}

function SandboxCard({ prompt, onOpenWord, onComplete }) {
  const required = prompt.required ?? 3;
  const [wordInput, setWordInput] = useState(""); // the single word currently being typed
  const [submitted, setSubmitted] = useState([]); // words submitted so far, in order
  const [duplicate, setDuplicate] = useState(false); // brief "already added" warning
  const [showKeyboard, setShowKeyboard] = useState(true);
  const inputRef = useRef(null);
  const duplicateTimer = useRef(null);
  const customIdRef = useRef(0); // monotonic — safe across add/remove, unlike list.length

  const meetsRequirement = submitted.length >= required;

  // One word per submission: matches against the prompt's word bank get tagged with
  // their word type/color; anything else still counts toward `required`, just untagged.
  const submitWord = () => {
    const trimmed = wordInput.trim();
    if (!trimmed) return;
    if (submitted.some((w) => w.thai === trimmed)) {
      setDuplicate(true);
      clearTimeout(duplicateTimer.current);
      duplicateTimer.current = setTimeout(() => setDuplicate(false), 1800);
      return;
    }
    const match = prompt.words
      .flatMap((cat) => cat.accepted.map((w) => ({ ...w, category: cat.category, color: cat.color })))
      .find((w) => w.thai === trimmed);
    customIdRef.current += 1;
    setSubmitted((list) => [...list, match ?? { id: `custom-${customIdRef.current}`, thai: trimmed, en: null, category: null, color: null }]);
    setWordInput("");
  };

  const removeWord = (id) => setSubmitted((list) => list.filter((w) => w.id !== id));

  const finish = () => meetsRequirement && onComplete({ words: submitted });

  // Enter with text in the box submits that word; Enter on an empty box jumps to
  // results once the requirement is already met.
  const { onKeyDown, onKeyUp, keyboard } = useThaiKeyboard({
    value: wordInput,
    onChange: setWordInput,
    inputRef,
    onEnter: () => { if (wordInput.trim()) submitWord(); else if (meetsRequirement) finish(); },
  });

  const pct = Math.min(100, Math.round((submitted.length / required) * 100));

  return (
    <>
      {/* ── image band ── */}
      <section className="relative bg-[#FBF1CF] dark:bg-[#2A2410] transition-colors duration-300 px-6 py-8 flex items-center justify-center">
        <div className="h-44 sm:h-52" style={{ animation: "float-soft 5.5s ease-in-out infinite" }}>
          <PromptArt art={prompt.art} imageUrl={prompt.imageUrl} />
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 lg:px-10 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-10 lg:gap-14">
          {/* ── left: question + answer + keyboard ── */}
          <section style={{ animation: "mmm-rise 0.5s ease both" }}>
            <h2 className="m-0 mb-2 text-center text-[clamp(22px,3.2vw,30px)] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              How would you describe this image?
            </h2>
            <p className="m-0 mb-5 text-center text-[14px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
              Submit at least {required} words in Thai — one at a time.
            </p>

            {/* progress toward the word requirement */}
            <div className="max-w-[560px] mx-auto mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[13px] font-bold text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                  {submitted.length} of {required} words
                </span>
                {meetsRequirement && (
                  <span className="text-[12px] font-bold text-[#4E9A46] dark:text-[#7BC74D]" style={quicksand}>
                    Requirement met ✓
                  </span>
                )}
              </div>
              <div className="h-2 rounded-full bg-[#EDEFF2] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-500 bg-linear-to-r from-[#7BD0E8] to-[#54B3D6]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <input
              ref={inputRef}
              autoFocus
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              onKeyDown={onKeyDown}
              onKeyUp={onKeyUp}
              placeholder="Type one word…"
              className={`w-full max-w-[560px] mx-auto block rounded-2xl border-2 bg-[#F7F9FA] dark:bg-[#0F1E35] outline-none transition-colors px-6 py-4 text-[18px] text-center text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#A5B0BC] dark:placeholder:text-[#5E7290] ${
                duplicate ? "border-[#F06A6A]" : "border-[#E2E8F0] dark:border-[#243A56] focus:border-[#7BC74D]"
              }`}
              style={quicksand}
            />
            <p className={`mt-2.5 text-center text-[13px] ${duplicate ? "font-bold text-[#C23B3B] dark:text-[#F0A0A0]" : "text-[#8A94A0] dark:text-[#7A8CA0]"}`} style={quicksand}>
              {duplicate
                ? "You've already added that word — try another."
                : meetsRequirement
                  ? "Press Enter to add another word, or see your results below."
                  : "Press Enter to add this word."}
            </p>

            {/* keyboard header + toggle */}
            <div className="flex items-center justify-between mt-7 mb-2.5 max-w-[720px] mx-auto">
              <p className="m-0 text-[13px] font-bold text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                Thai keyboard — tap a key or type on yours, it types Thai and lights up as you go
              </p>
              <button
                onClick={() => setShowKeyboard((s) => !s)}
                className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer text-[13px] font-bold text-[#7A8696] dark:text-[#8AA6C4] hover:text-[#3E7A2E] dark:hover:text-[#A8E06C] transition-colors"
                style={quicksand}
              >
                <KeyboardIcon className="w-5 h-5" />
                {showKeyboard ? "Hide" : "Show"}
              </button>
            </div>

            {showKeyboard && (
              <div className="max-w-[720px] mx-auto" style={{ animation: "mmm-rise 0.4s ease both" }}>
                {keyboard}
              </div>
            )}
          </section>

          {/* ── right: submitted word list ── */}
          <aside style={{ animation: "mmm-rise 0.5s 0.1s ease both" }}>
            <div className="flex items-center gap-3.5 mb-6">
              <span
                className="flex items-center justify-center w-12 h-12 rounded-2xl bg-linear-to-br from-[#7BD0E8] to-[#54B3D6] text-white text-[24px] font-black shadow-[0_4px_12px_rgba(84,179,214,0.4)]"
                style={nunito}
                aria-hidden="true"
              >
                ก
              </span>
              <h3 className="m-0 text-[26px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                Your words
              </h3>
              <span className="ml-auto text-[15px] font-extrabold text-[#7A8696] dark:text-[#8AA6C4]" style={nunito}>
                {submitted.length} of {required}
              </span>
            </div>

            {submitted.length > 0 ? (
              <div className="flex flex-col gap-4">
                {submitted.map((w) => {
                  const dictValid = hasEntry(w.id);
                  const bg = w.color || "#8A94A0";
                  return (
                    <div
                      key={w.id}
                      className="flex items-center gap-3 rounded-2xl bg-[#F0F3F6] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-4 py-3 min-h-[68px]"
                      style={{ animation: "mmm-pop 0.4s cubic-bezier(.34,1.56,.64,1) both" }}
                    >
                      {w.category && (
                        <span
                          className="shrink-0 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white"
                          style={{ ...quicksand, background: bg }}
                        >
                          {w.category}
                        </span>
                      )}
                      <span
                        className="rounded-xl px-5 py-2 text-[20px] font-black text-white shadow-sm"
                        style={{ ...nunito, background: bg }}
                      >
                        {w.thai}
                      </span>
                      {w.en && (
                        <span className="text-[17px] font-bold text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                          {w.en}
                        </span>
                      )}
                      <button
                        onClick={() => removeWord(w.id)}
                        title={`Remove “${w.thai}”`}
                        aria-label={`Remove ${w.thai}`}
                        className="ml-auto flex items-center justify-center w-8 h-8 rounded-full border-none shadow-sm bg-[#E2E8F0] dark:bg-white/10 text-[#5A6A70] dark:text-[#9FB6C0] cursor-pointer hover:bg-[#F06A6A] hover:text-white transition-colors shrink-0"
                      >
                        <CrossIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => dictValid && onOpenWord(w.id)}
                        disabled={!dictValid}
                        title={dictValid ? `Open “${w.thai}” in the dictionary` : `No dictionary entry for “${w.thai}” yet`}
                        aria-label={`Open ${w.thai} in the dictionary`}
                        className={`flex items-center justify-center w-10 h-10 rounded-full border-none shadow-sm transition-transform duration-200 shrink-0 ${
                          dictValid
                            ? "bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] cursor-pointer hover:translate-x-1"
                            : "bg-[#D5DAE0] dark:bg-white/10 text-white/70 dark:text-white/30 cursor-not-allowed"
                        }`}
                      >
                        <ArrowIcon className="w-5 h-5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-[#D5DAE0] dark:border-[#3A5A7A] px-4 py-8 text-center">
                <p className="m-0 text-[14px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                  Submit a word above — it'll show up here.
                </p>
              </div>
            )}

            <div className="mt-7 flex justify-center">
              <button
                onClick={finish}
                disabled={!meetsRequirement}
                className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                style={nunito}
              >
                See my results <span aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

/* ─────────────────────────── answer evaluation ─────────────────────────── */
function ResultView({ prompt, result, onOpenWord, onNext }) {
  const { words } = result;
  const recognizedCount = words.filter((w) => w.category).length;
  // "User Synonyms" — same feature/pattern as Dictionary's, and lives here on the
  // answer page rather than the input page for the same reason: it's a reflection on
  // what you just described, not part of composing it, so it doesn't clutter the
  // submission flow. These are the user's own vocabulary (kept for their own learning)
  // and doubles as feedback for us on what the word bank is missing.
  const [suggestions, setSuggestions] = useState([]);
  const [addingSuggestion, setAddingSuggestion] = useState(false);
  const [suggestionDraft, setSuggestionDraft] = useState("");
  const suggestionInputRef = useRef(null);
  const addSuggestion = () => {
    const v = suggestionDraft.trim();
    if (v && !suggestions.includes(v)) setSuggestions((list) => [...list, v]);
    setSuggestionDraft("");
    setAddingSuggestion(false); // also hides the popup keyboard, tied to this same flag
  };
  const removeSuggestion = (s) => setSuggestions((list) => list.filter((x) => x !== s));
  // Popup keyboard for the synonym box — shown only while adding (see JSX below), and
  // dismissed the moment a word is submitted since addSuggestion() clears addingSuggestion.
  const { onKeyDown: onSynKeyDown, onKeyUp: onSynKeyUp, keyboard: synKeyboard } = useThaiKeyboard({
    value: suggestionDraft,
    onChange: setSuggestionDraft,
    inputRef: suggestionInputRef,
    onEnter: addSuggestion,
  });

  const verdict = recognizedCount === 0
    ? { icon: "🌱", title: "Nice try — no recognized words yet", sub: `You submitted ${words.length} word${words.length === 1 ? "" : "s"} — check the example sentences below for inspiration.` }
    : { icon: "🎉", title: "Nice description!", sub: `You submitted ${words.length} word${words.length === 1 ? "" : "s"}, ${recognizedCount} recognized — see the breakdown below.` };

  return (
    <div className="relative z-10 mx-auto max-w-[1280px] px-6 lg:px-10 pt-6 pb-16">
      {/* ── verdict banner ── */}
      <div
        className="relative overflow-hidden flex items-center gap-5 rounded-[28px] bg-linear-to-r from-[#DCEFF6] to-[#E4F3DC] dark:from-[#10222E] dark:to-[#15251A] px-7 py-6"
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
            {verdict.sub}
          </p>
        </div>
        <div className="ml-auto hidden sm:block h-20 shrink-0 opacity-80" aria-hidden="true">
          <PromptArt art={prompt.art} imageUrl={prompt.imageUrl} />
        </div>
      </div>

      <div className="mt-9 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-10 lg:gap-14">
        {/* ── left: the user's answer + composition check ── */}
        <section className="flex flex-col gap-8" style={{ animation: "mmm-rise 0.5s 0.1s ease both" }}>
          <div>
            <div className="flex items-baseline gap-2.5 mb-3">
              <h3 className="m-0 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                Your Words
              </h3>
              <span className="text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                ({words.length} submitted{recognizedCount > 0 ? `, ${recognizedCount} recognized` : ""})
              </span>
            </div>
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border-2 border-[#E2E8F0] dark:border-[#243A56] px-6 py-5">
              <div className="flex flex-wrap items-center gap-3">
                {words.map((w, i) => {
                  const dictValid = hasEntry(w.id);
                  const bg = w.color || "#8A94A0";
                  return (
                    <button
                      key={w.id}
                      onClick={() => dictValid && onOpenWord(w.id)}
                      disabled={!dictValid}
                      title={dictValid ? `Open “${w.thai}” in the dictionary` : `No dictionary entry for “${w.thai}” yet`}
                      className={`relative flex flex-col items-center gap-0.5 rounded-xl px-4 py-2 border-none text-white shadow-sm transition-transform duration-200 ${
                        dictValid ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
                      }`}
                      style={{ background: bg, animation: `mmm-pop 0.45s ${0.15 + i * 0.1}s cubic-bezier(.34,1.56,.64,1) both` }}
                    >
                      {/* recognized (matched a prompt category) vs. free-typed — same
                          ✓ convention as the "Possible Answers" list below */}
                      {w.category && (
                        <span
                          aria-hidden="true"
                          title="Recognized word"
                          className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4.5 h-4.5 rounded-full bg-white text-[#4E9A46] text-[10px] font-black leading-none shadow-sm"
                        >
                          ✓
                        </span>
                      )}
                      <span className="text-[18px] font-black leading-none" style={nunito}>{w.thai}</span>
                      {w.category && (
                        <span className="text-[10px] font-bold uppercase tracking-wide opacity-90" style={quicksand}>{w.category}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2.5 mb-3">
              <h3 className="m-0 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                Possible Answers
              </h3>
              <span className="text-[13px] text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                (recognized vocabulary for this image)
              </span>
            </div>
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border-2 border-[#E2E8F0] dark:border-[#243A56] px-6 py-5">
              <div className="flex flex-col gap-4">
                {prompt.words.map((cat) => (
                  <div key={cat.id}>
                    <span
                      className="inline-block rounded-full px-3 py-1 mb-2 text-[11px] font-bold uppercase tracking-wide text-white"
                      style={{ background: cat.color }}
                    >
                      {cat.category}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {cat.accepted.map((w) => {
                        const used = words.some((sw) => sw.id === w.id);
                        return (
                          <span
                            key={w.id}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[14px] font-bold ${
                              used
                                ? "bg-[#EDEFF2] dark:bg-white/5 border-transparent text-[#8A94A0] dark:text-[#7A8CA0] line-through"
                                : "bg-white dark:bg-[#0F1E35] border-[#E2E8F0] dark:border-[#243A56] text-[#2D3748] dark:text-[#E8F0F8]"
                            }`}
                            style={quicksand}
                          >
                            {used && <span aria-hidden="true">✓</span>}
                            {w.thai}
                            <span className="text-[12px] font-normal opacity-75">{w.en}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFF9E6] dark:bg-[#2A2410] border border-dashed border-[#F0E4B0] dark:border-[#4A3F1A] px-5 py-4">
            <p className="m-0 text-[13px] font-black uppercase tracking-wide text-[#B5740F] dark:text-[#F0C36B]" style={nunito}>💡 Know a word we missed?</p>
            <p className="m-0 mt-1.5 mb-3 text-[13px] leading-relaxed text-[#5A4A20] dark:text-[#E0D5A8]" style={quicksand}>
              Add it as your own — it&rsquo;s yours to keep, and a suggestion for our word bank.
            </p>

            {suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                {suggestions.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-white/10 pl-3.5 pr-2 py-1.5 text-[14px] font-bold text-[#8A6A20] dark:text-[#F0C878]"
                    style={quicksand}
                  >
                    {s}
                    <button
                      onClick={() => removeSuggestion(s)}
                      aria-label={`Remove suggestion ${s}`}
                      className="flex items-center justify-center w-4.5 h-4.5 rounded-full bg-black/10 dark:bg-white/20 text-[#8A6A20] dark:text-[#F0C878] border-none cursor-pointer hover:bg-[#D9534F] hover:text-white transition-colors text-[12px] leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {addingSuggestion ? (
              <div>
                <input
                  ref={suggestionInputRef}
                  autoFocus
                  value={suggestionDraft}
                  onChange={(e) => setSuggestionDraft(e.target.value)}
                  onKeyDown={onSynKeyDown}
                  onKeyUp={onSynKeyUp}
                  onBlur={addSuggestion}
                  placeholder="a word in Thai…"
                  className="w-full max-w-56 rounded-full bg-white dark:bg-[#0F1E35] border border-[#F0E4B0] dark:border-[#4A3F1A] outline-none px-4 py-2 text-[14px] text-[#2D3748] dark:text-[#E8F0F8]"
                  style={quicksand}
                />
                <div className="mt-2.5 max-w-[520px]">{synKeyboard}</div>
              </div>
            ) : (
              <button
                onClick={() => setAddingSuggestion(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#4A5568] dark:bg-[#243A56] px-3.5 py-1.5 text-[13px] font-bold text-white border-none cursor-pointer hover:bg-[#2D3748] transition-colors"
                style={quicksand}
              >
                + User Synonyms
              </button>
            )}
          </div>
        </section>

        {/* ── right: model answers + tip ── */}
        <aside className="flex flex-col gap-8" style={{ animation: "mmm-rise 0.5s 0.2s ease both" }}>
          <div>
            <h3 className="m-0 mb-3 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              Example Sentences
            </h3>
            <div className="flex flex-col gap-3">
              {prompt.solutions.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3.5 rounded-2xl bg-[#F0F3F6] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-3.5"
                  style={{ animation: `mmm-rise 0.45s ${0.25 + i * 0.08}s ease both` }}
                >
                  <button
                    aria-label="Play pronunciation"
                    title="Play pronunciation"
                    className="flex items-center justify-center w-9 h-9 shrink-0 rounded-full bg-white dark:bg-white/10 text-[#5A6A70] dark:text-[#A8BCA0] border-none cursor-pointer hover:bg-[#E2E8F0] dark:hover:bg-white/20 transition-colors"
                  >
                    <SpeakerIcon className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <p className="m-0 text-[17px] font-bold text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>{s.thai}</p>
                    <p className="m-0 mt-0.5 text-[13.5px] italic text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>{s.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {prompt.tip && (
            <div className="rounded-2xl bg-[#FFF9E6] dark:bg-[#2A2410] border border-[#F0E4B0] dark:border-[#4A3F1A] px-5 py-4">
              <p className="m-0 text-[13px] font-black uppercase tracking-wide text-[#B5740F] dark:text-[#F0C36B]" style={nunito}>💬 Usage tip</p>
              <p className="m-0 mt-1.5 text-[14.5px] leading-relaxed text-[#5A4A20] dark:text-[#E0D5A8]" style={quicksand}>{prompt.tip}</p>
            </div>
          )}
        </aside>
      </div>

      {/* ── actions ── */}
      <div className="mt-12 flex justify-center">
        <button
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
          style={nunito}
        >
          Next review <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────── keyboard pieces ─────────────────────────── */
function Key({ label, shiftLabel, lit, onPress, wide = 1, small = false }) {
  return (
    <button
      // preventDefault on mousedown keeps focus in the sentence input while clicking keys
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      aria-label={`Key ${label}`}
      className={`
        relative flex flex-col items-center justify-center h-11 rounded-lg border cursor-pointer
        transition-colors duration-150 select-none
        ${lit
          ? "bg-[#7BC74D] border-[#5BA332] text-white shadow-[0_0_10px_rgba(123,199,77,0.55)]"
          : "bg-white dark:bg-[#0F1E35] border-[#D5DAE0] dark:border-[#243A56] text-[#2D3748] dark:text-[#E8F0F8] hover:bg-[#F1F8E2] dark:hover:bg-[#16260E]"}
      `}
      style={{ flex: wide }}
    >
      {shiftLabel && (
        <span className={`absolute top-0.5 left-1.5 text-[9px] leading-none ${lit ? "text-white/80" : "text-[#A5B0BC] dark:text-[#5E7290]"}`} style={quicksand}>
          {shiftLabel}
        </span>
      )}
      <span className={small ? "text-[11px] font-bold" : "text-[16px] font-bold leading-none mt-1"} style={quicksand}>
        {label}
      </span>
    </button>
  );
}

function Spacer({ flex }) {
  return <span aria-hidden="true" className="rounded-lg bg-[#D5DAE0]/60 dark:bg-white/8 h-11" style={{ flex }} />;
}

// Sticky shift — tap to lock the shifted layer (Thai numerals & rarer letters), tap
// again to release. Holding physical Shift previews the same layer momentarily.
function ShiftKey({ active, onPress }) {
  return (
    <button
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      aria-label="Shift"
      aria-pressed={active}
      className={`
        flex items-center justify-center h-11 rounded-lg border cursor-pointer
        transition-colors duration-150 select-none text-[16px] font-bold
        ${active
          ? "bg-[#4A5568] dark:bg-[#5B9FD6] border-[#2D3748] dark:border-[#3E7EC9] text-white shadow-inner"
          : "bg-[#E2E6EB] dark:bg-white/10 border-[#D5DAE0] dark:border-[#243A56] text-[#5A6A70] dark:text-[#9FB6C0] hover:bg-[#D5DAE0] dark:hover:bg-white/15"}
      `}
      style={{ flex: 1.5 }}
    >
      ⇧
    </button>
  );
}

/* ─────────────────────────── prompt artwork ─────────────────────────── */
// Placeholder art registry — swap for <img src={prompt.imageUrl}> when the API serves real images.
function PromptArt({ art, imageUrl }) {
  if (imageUrl) return <img src={imageUrl} alt="" className="h-full w-auto object-contain" />;
  if (art === "turtle") return <TurtleArt />;
  return null;
}

function TurtleArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-auto" role="img" aria-label="A big green turtle">
      {/* legs */}
      <ellipse cx="78" cy="128" rx="16" ry="12" fill="#9CCB84" />
      <ellipse cx="168" cy="128" rx="16" ry="12" fill="#9CCB84" />
      {/* tail */}
      <path d="M196 118 Q214 112 210 126 Q202 132 194 127 Z" fill="#9CCB84" />
      {/* head */}
      <circle cx="52" cy="78" r="26" fill="#9CCB84" />
      <circle cx="44" cy="72" r="3.5" fill="#2D3748" />
      <path d="M40 86 Q47 91 54 86" stroke="#4E7F4E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* shell */}
      <path d="M66 118 Q64 58 126 52 Q192 48 196 112 Q196 124 182 124 L80 124 Q66 124 66 118 Z" fill="#4E8F4E" />
      {/* shell crosshatch */}
      <g stroke="#2F6B2F" strokeWidth="7" strokeLinecap="round">
        <path d="M92 66 L172 108" />
        <path d="M118 56 L188 92" />
        <path d="M148 54 L100 116" />
        <path d="M176 62 L128 118" />
        <path d="M84 92 L120 118" />
      </g>
    </svg>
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

function ArrowIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CrossIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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

function KeyboardIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 10h1.5M10 10h1.5M14 10h1.5M18 10h.01M6 14h.01M9 14h6M18 14h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
