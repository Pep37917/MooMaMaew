import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import DictionaryPage, { DICTIONARY } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// ── placeholder prompt queue (replace with API fetch) ──
// e.g. useEffect(() => { fetch("/api/alt-reviews/next").then(r => r.json()).then(setPrompt) }, [])
// `art` keys into ART below — swap for real image URLs once the backend serves them.
// `words` are the sentence's target *categories* (noun/adjective/slang…), built one at a
// time in order — each has a pool of `accepted` words, any one of which satisfies that
// slot, so e.g. either "green" or "big" fills the Adjective box. The user submits a word
// per category (see SandboxCard); the next category only becomes active once the current
// one is answered correctly.
const PROMPTS = [
  {
    id: "turtle",
    art: "turtle",
    words: [
      {
        id: "noun", category: "Noun", color: "#B678E0",
        accepted: [{ id: "tao", thai: "เต่า", en: "Turtle" }],
      },
      {
        id: "adjective", category: "Adjective", color: "#4FB06A",
        accepted: [
          { id: "khiao", thai: "เขียว", en: "Green" },
          { id: "yai",   thai: "ใหญ่",  en: "Big" },
        ],
      },
      {
        id: "slang", category: "Slang", color: "#F0865E",
        accepted: [
          { id: "kord", thai: "โคตร", en: "Extremely (slang)" },
          { id: "maak", thai: "มาก",  en: "Very" },
        ],
      },
    ],
    // model answers shown on the evaluation page (placeholder — API later)
    solutions: [
      { thai: "เต่าสีเขียวตัวใหญ่มาก",      en: "A very big green turtle" },
      { thai: "เต่าตัวนี้ทั้งเขียวทั้งใหญ่", en: "This turtle is both green and big" },
      { thai: "เต่าเขียวตัวนี้โคตรใหญ่",    en: "This green turtle is crazy big (slang)" },
    ],
    tip: "“โคตร” is casual slang — perfect with friends, but swap it for “มาก” in polite or formal settings.",
  },
];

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

export default function AlternativeReviewSession({
  onBack,
  onNextReview = () => console.log("→ next alternative review prompt (queue advance built later)"),
}) {
  const { user } = useAuth();
  const [dictId, setDictId] = useState(null);
  // Once the user submits (or gives up), the evaluation view takes over:
  // { sentence, matched: [word|null per category], gaveUp }
  const [result, setResult] = useState(null);
  const prompt = PROMPTS[0];

  // The review stays mounted (hidden) while a dictionary subpage is open, so the
  // typed sentence and tracker state survive the round-trip — same pattern as ReviewSession.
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

        {/* key on prompt id → all sentence/tracker state resets when the queue advances.
            The sandbox stays mounted (hidden) behind the evaluation view so "Try again"
            brings the typed sentence back untouched. */}
        <div className={result ? "hidden" : ""}>
          <SandboxCard key={prompt.id} prompt={prompt} onOpenWord={setDictId} onComplete={setResult} />
        </div>

        {result && (
          <ResultView
            prompt={prompt}
            result={result}
            onOpenWord={setDictId}
            onRetry={() => setResult(null)}
            onNext={onNextReview}
          />
        )}
      </div>

      {dictId && <DictionaryPage entryId={dictId} onBack={() => setDictId(null)} />}
    </>
  );
}

function SandboxCard({ prompt, onOpenWord, onComplete }) {
  const [value, setValue] = useState(""); // the word currently being typed for the active box
  const [filled, setFilled] = useState(() => prompt.words.map(() => null)); // submitted word per category, in order
  const [activeIndex, setActiveIndex] = useState(0); // which category box is open for submission
  const [shake, setShake] = useState(false); // wrong-answer feedback on the active box
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [litKey, setLitKey] = useState(null);
  const [shiftLock, setShiftLock] = useState(false); // sticky — tapped ⇧ on screen
  const [shiftHeld, setShiftHeld] = useState(false); // momentary — physical Shift held
  const inputRef = useRef(null);
  const flashTimer = useRef(null);
  const shakeTimer = useRef(null);
  const shifted = shiftLock || shiftHeld;
  const allMatched = filled.every(Boolean);
  const activeCategory = prompt.words[activeIndex];

  // Briefly light up the on-screen key matching the character just typed/clicked.
  const flash = (ch) => {
    setLitKey(ch);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setLitKey(null), 350);
  };

  // Insert at the caret (not append) so on-screen taps and physical keystrokes mix
  // cleanly even when the user moves the cursor mid-sentence. The caret position is
  // restored in an effect — setting it inline races React's re-render, which resets
  // the caret to the end when the controlled value changes.
  const caretRef = useRef(null);
  useEffect(() => {
    if (caretRef.current != null) {
      inputRef.current?.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  }, [value]);

  const insertChar = (ch) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    caretRef.current = start + ch.length;
    setValue((v) => v.slice(0, start) + ch + v.slice(end));
  };

  const backspace = () => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const from = start === end ? Math.max(0, start - 1) : start;
    caretRef.current = from;
    setValue((v) => v.slice(0, from) + v.slice(end));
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
    if (e.key === "Shift") { setShiftHeld(true); return; }
    if (e.key === "Backspace") { flash("⌫"); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return; // keep shortcuts (⌘A, ⌘R…) intact
    if (/[\u0E00-\u0E7F]/.test(e.key)) { flash(e.key); return; }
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

  // One word, one box: the typed word must exactly match one of the active category's
  // accepted words. A hit locks that box and opens the next one; a miss just shakes —
  // the user can't skip ahead, so the sentence always builds Noun → Adjective → Slang.
  const submitWord = (e) => {
    e?.preventDefault();
    const val = value.trim();
    if (!val || allMatched) return;
    const hit = activeCategory.accepted.find((w) => w.thai === val);
    if (hit) {
      setFilled((f) => f.map((w, i) => (i === activeIndex ? hit : w)));
      setActiveIndex((i) => i + 1);
      setValue("");
    } else {
      setShake(true);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 500);
    }
  };

  // Include whatever's still in the box (an unsubmitted attempt) so giving up mid-word
  // doesn't silently drop it from the result page's display.
  const buildSentence = () => filled.map((w) => w?.thai ?? "").join("") + (allMatched ? "" : value.trim());

  return (
    <>
      {/* ── image band ── */}
      <section className="relative bg-[#FBF1CF] dark:bg-[#2A2410] transition-colors duration-300 px-6 py-8 flex items-center justify-center">
        <div className="h-44 sm:h-52" style={{ animation: "float-soft 5.5s ease-in-out infinite" }}>
          <PromptArt art={prompt.art} />
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 lg:px-10 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-10 lg:gap-14">
          {/* ── left: question + answer + keyboard ── */}
          <section style={{ animation: "mmm-rise 0.5s ease both" }}>
            <h2 className="m-0 mb-2 text-center text-[clamp(22px,3.2vw,30px)] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              How would you describe this image?
            </h2>

            {!allMatched ? (
              <>
                <p className="m-0 mb-5 text-center text-[15px] font-extrabold" style={{ ...quicksand, color: activeCategory.color }}>
                  Type a {activeCategory.category} in Thai
                </p>

                <form onSubmit={submitWord} className="max-w-[560px] mx-auto">
                  <div
                    className={`flex items-stretch gap-3 rounded-2xl border-2 bg-[#F7F9FA] dark:bg-[#0F1E35] overflow-hidden transition-colors focus-within:border-[#7BC74D] ${shake ? "border-[#F0A79F] animate-[mmm-shake_0.4s_ease]" : "border-[#E2E8F0] dark:border-[#243A56]"}`}
                  >
                    <input
                      ref={inputRef}
                      autoFocus
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      onKeyDown={onKeyDown}
                      onKeyUp={onKeyUp}
                      placeholder={`Type the ${activeCategory.category.toLowerCase()}…`}
                      className="flex-1 bg-transparent border-none outline-none px-6 py-4 text-[18px] text-center text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#A5B0BC] dark:placeholder:text-[#5E7290]"
                      style={quicksand}
                    />
                    <button
                      type="submit"
                      disabled={!value.trim()}
                      className="shrink-0 px-6 my-2 mr-2 rounded-xl bg-[#4E9A46] disabled:bg-[#B9C9A8] text-white text-[15px] font-extrabold cursor-pointer disabled:cursor-not-allowed border-none transition-colors hover:bg-[#3E7A2E]"
                      style={nunito}
                    >
                      Check
                    </button>
                  </div>
                </form>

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
                  <div
                    className="max-w-[720px] mx-auto rounded-2xl bg-[#EDEFF2] dark:bg-white/5 border border-[#E2E8F0] dark:border-[#243A56] p-2.5 flex flex-col gap-1.5"
                    style={{ animation: "mmm-rise 0.4s ease both" }}
                  >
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
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center" style={{ animation: "mmm-rise 0.4s ease both" }}>
                <span className="text-[48px]" aria-hidden="true">🎉</span>
                <p className="m-0 text-[20px] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>All words submitted!</p>
                <p className="m-0 text-[15px] text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>
                  Check your sentence on the right, then see your results.
                </p>
              </div>
            )}
          </section>

          {/* ── right: sentence composition tracker ── */}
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
                {filled.filter(Boolean).length}/{prompt.words.length}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {prompt.words.map((cat, i) => {
                const word = filled[i];
                const isActive = i === activeIndex && !word;
                const isUpcoming = i > activeIndex;
                const dictValid = word && !!DICTIONARY[word.id];
                return (
                  <div
                    key={cat.id}
                    className="flex items-center gap-3 rounded-2xl border-2 bg-[#F0F3F6] dark:bg-[#0F1E35] px-4 py-3 min-h-[68px] transition-all duration-300"
                    style={{
                      borderColor: isActive ? cat.color : "transparent",
                      boxShadow: isActive ? `0 0 0 4px ${cat.color}22` : "none",
                    }}
                  >
                    {/* category tag is always visible — the flow is fill-in-the-blank now,
                        so the user needs to know what's expected in every box up front */}
                    <span
                      className="shrink-0 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white transition-opacity duration-300"
                      style={{ ...quicksand, background: word || isActive ? cat.color : "#8A94A8", opacity: isUpcoming ? 0.5 : 1 }}
                    >
                      {cat.category}
                    </span>

                    {word ? (
                      <>
                        <span
                          className="rounded-xl px-5 py-2 text-[20px] font-black text-white shadow-sm"
                          style={{ ...nunito, background: cat.color, animation: "mmm-pop 0.45s cubic-bezier(.34,1.56,.64,1) both" }}
                        >
                          {word.thai}
                        </span>
                        <span className="text-[17px] font-bold text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                          {word.en}
                        </span>
                        <button
                          onClick={() => dictValid && onOpenWord(word.id)}
                          disabled={!dictValid}
                          title={dictValid ? `Open “${word.thai}” in the dictionary` : `No dictionary entry for “${word.thai}” yet`}
                          aria-label={`Open ${word.en} in the dictionary`}
                          className={`ml-auto flex items-center justify-center w-10 h-10 rounded-full border-none shadow-sm transition-transform duration-200 ${
                            dictValid
                              ? "bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] cursor-pointer hover:translate-x-1"
                              : "bg-[#D5DAE0] dark:bg-white/10 text-white/70 dark:text-white/30 cursor-not-allowed"
                          }`}
                        >
                          <ArrowIcon className="w-5 h-5" />
                        </button>
                      </>
                    ) : isActive ? (
                      <span className="flex items-center gap-2 text-[14px] italic text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                        <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: cat.color }} aria-hidden="true" />
                        Type it on the left
                      </span>
                    ) : (
                      <span className="rounded-xl w-24 h-10 bg-[#E2E8ED] dark:bg-white/10 opacity-60" aria-hidden="true" />
                    )}
                  </div>
                );
              })}
            </div>

            {allMatched ? (
              <div className="mt-7 flex flex-col items-center gap-4" style={{ animation: "mmm-rise 0.45s ease both" }}>
                <p className="m-0 text-[16px] font-extrabold text-[#3E7A2E] dark:text-[#A8E06C] text-center" style={nunito}>
                  🎉 You used every word — nicely done!
                </p>
                <button
                  onClick={() => onComplete({ sentence: buildSentence(), matched: filled, gaveUp: false })}
                  className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
                  style={nunito}
                >
                  See my results <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              // escape hatch: stuck users skip straight to the answer reveal — this is the
              // only way to reach results before every box is filled
              <div className="mt-7 flex justify-center">
                <button
                  onClick={() => onComplete({ sentence: buildSentence(), matched: filled, gaveUp: true })}
                  className="rounded-full bg-transparent border-2 border-[#D5DAE0] dark:border-[#3A5A7A] px-6 py-2.5 text-[14px] font-extrabold text-[#7A8696] dark:text-[#8AA6C4] cursor-pointer hover:border-[#8A94A0] hover:text-[#4A5568] dark:hover:border-[#5E7A9A] dark:hover:text-[#C4D2E0] transition-colors"
                  style={nunito}
                >
                  Finish for now — show me the answer
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}

/* ─────────────────────────── answer evaluation ─────────────────────────── */
// Splits the sentence into plain/highlighted segments so each matched word renders
// in its category color inside the user's own sentence.
function highlightSegments(sentence, positioned) {
  const sorted = positioned.filter((p) => p && p.index >= 0).sort((a, b) => a.index - b.index);
  const segs = [];
  let pos = 0;
  for (const m of sorted) {
    if (m.index > pos) segs.push({ text: sentence.slice(pos, m.index) });
    segs.push({ text: m.thai, color: m.color });
    pos = m.index + m.thai.length;
  }
  if (pos < sentence.length) segs.push({ text: sentence.slice(pos) });
  return segs;
}

function ResultView({ prompt, result, onOpenWord, onRetry, onNext }) {
  const { sentence, matched, gaveUp } = result;
  const total = prompt.words.length;
  const usedCount = matched.filter(Boolean).length;

  // Position each matched word in the sentence; category order is already the
  // expected order (Noun → Adjective → Slang), so ascending indices = correct order.
  const positioned = matched.map((m, i) =>
    m ? { ...m, color: prompt.words[i].color, category: prompt.words[i].category, index: sentence.indexOf(m.thai) } : null
  );
  const idxs = positioned.filter(Boolean).map((p) => p.index);
  const orderKnown = idxs.length >= 2;
  const orderCorrect = orderKnown && idxs.every((p, i) => i === 0 || idxs[i - 1] <= p);
  const expectedOrder = prompt.words.map((w) => w.category).join(" → ");

  const perfect = !gaveUp && usedCount === total && (!orderKnown || orderCorrect);
  const verdict = gaveUp
    ? { icon: "💡", title: "No worries — here's the breakdown", sub: "Study the pieces below, then give it another go." }
    : perfect
      ? { icon: "🎉", title: "สุดยอด! Excellent sentence!", sub: "Every word in place and in the right order." }
      : usedCount === total
        ? { icon: "✍️", title: "All words used — check the order", sub: `Thai usually goes ${expectedOrder}.` }
        : { icon: "🌱", title: "Nice try — a few pieces missing", sub: "Compare with the solutions below and try again." };

  const userOrder = positioned.filter(Boolean).sort((a, b) => a.index - b.index);
  const missing = prompt.words.filter((_, i) => !matched[i]);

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
          <PromptArt art={prompt.art} />
        </div>
      </div>

      <div className="mt-9 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-10 lg:gap-14">
        {/* ── left: the user's answer + composition check ── */}
        <section className="flex flex-col gap-8" style={{ animation: "mmm-rise 0.5s 0.1s ease both" }}>
          <div>
            <h3 className="m-0 mb-3 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              Your answer
            </h3>
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border-2 border-[#E2E8F0] dark:border-[#243A56] px-6 py-5 text-center">
              {sentence.trim() ? (
                <p className="m-0 text-[24px] leading-relaxed text-[#2D3748] dark:text-[#E8F0F8]" style={quicksand}>
                  {highlightSegments(sentence, positioned).map((seg, i) =>
                    seg.color ? (
                      <mark key={i} className="rounded-lg px-1.5 py-0.5 text-white font-bold" style={{ background: seg.color }}>
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </p>
              ) : (
                <p className="m-0 text-[16px] italic text-[#8A94A0] dark:text-[#7A8CA0]" style={quicksand}>
                  You skipped this one — no sentence yet.
                </p>
              )}
            </div>
          </div>

          <div>
            <h3 className="m-0 mb-3 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              Sentence composition
            </h3>
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border-2 border-[#E2E8F0] dark:border-[#243A56] px-6 py-5">
              <div className="flex flex-wrap items-center gap-3">
                {userOrder.map((p, i) => {
                  const dictValid = !!DICTIONARY[p.id];
                  return (
                    <span key={p.id} className="flex items-center gap-3">
                      {i > 0 && <span className="text-[20px] font-black text-[#B9C4D2] dark:text-[#3A5A7A]" aria-hidden="true">→</span>}
                      <button
                        onClick={() => dictValid && onOpenWord(p.id)}
                        disabled={!dictValid}
                        title={dictValid ? `Open “${p.thai}” in the dictionary` : `No dictionary entry for “${p.thai}” yet`}
                        className={`flex flex-col items-center gap-0.5 rounded-xl px-4 py-2 border-none text-white shadow-sm transition-transform duration-200 ${
                          dictValid ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
                        }`}
                        style={{ background: p.color, animation: `mmm-pop 0.45s ${0.15 + i * 0.1}s cubic-bezier(.34,1.56,.64,1) both` }}
                      >
                        <span className="text-[18px] font-black leading-none" style={nunito}>{p.thai}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wide opacity-90" style={quicksand}>{p.category}</span>
                      </button>
                    </span>
                  );
                })}
                {missing.map((cat) => (
                  <span key={cat.id} className="flex items-center gap-3">
                    {(userOrder.length > 0 || missing.indexOf(cat) > 0) && (
                      <span className="text-[20px] font-black text-[#B9C4D2] dark:text-[#3A5A7A]" aria-hidden="true">→</span>
                    )}
                    <span
                      className="flex flex-col items-center gap-0.5 rounded-xl px-4 py-2 border-2 border-dashed border-[#C4CEDA] dark:border-[#3A5A7A] text-[#8A94A0] dark:text-[#7A8CA0]"
                    >
                      <span className="text-[18px] font-black leading-none" style={nunito}>?</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide" style={quicksand}>{cat.category}</span>
                    </span>
                  </span>
                ))}
              </div>

              <div className={`mt-5 flex items-center gap-2.5 rounded-xl px-4 py-3 ${
                !orderKnown
                  ? "bg-[#EDEFF2] dark:bg-white/5"
                  : orderCorrect
                    ? "bg-[#EBF7DC] dark:bg-[#16260E]"
                    : "bg-[#FCECEA] dark:bg-[#2A1512]"
              }`}>
                <span className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 text-white text-[13px] font-black ${
                  !orderKnown ? "bg-[#8A94A0]" : orderCorrect ? "bg-[#4E9A46]" : "bg-[#D9534F]"
                }`} aria-hidden="true">
                  {!orderKnown ? "–" : orderCorrect ? "✓" : "✗"}
                </span>
                <p className={`m-0 text-[14px] font-bold ${
                  !orderKnown
                    ? "text-[#5A6A70] dark:text-[#9FB6C0]"
                    : orderCorrect
                      ? "text-[#2E6A22] dark:text-[#A8E06C]"
                      : "text-[#A33530] dark:text-[#F0A79F]"
                }`} style={quicksand}>
                  {!orderKnown
                    ? `Use at least two words to check the order (${expectedOrder}).`
                    : orderCorrect
                      ? `Word order matches ${expectedOrder} — nice structure!`
                      : `Check the order — Thai usually goes ${expectedOrder}.`}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── right: score tiles + model answers ── */}
        <aside className="flex flex-col gap-8" style={{ animation: "mmm-rise 0.5s 0.2s ease both" }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-4">
              <span className="flex items-center justify-center w-10 h-10 rounded-xl text-[18px] shadow-sm bg-linear-to-br from-[#8FD46A] to-[#4E9A46]" aria-hidden="true">📝</span>
              <p className="m-0 mt-3 text-[26px] font-black leading-none text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
                {usedCount}<span className="text-[15px] font-extrabold text-[#8A94A0]">/{total}</span>
              </p>
              <p className="m-0 mt-1 text-[12.5px] font-bold text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>Words used</p>
              <div className="mt-2.5 h-2 rounded-full bg-[#E2E8ED] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-linear-to-r from-[#8FD46A] to-[#4E9A46] transition-[width] duration-700 ease-out"
                  style={{ width: `${(usedCount / total) * 100}%` }}
                />
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F9FA] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-5 py-4">
              <span className="flex items-center justify-center w-10 h-10 rounded-xl text-[18px] shadow-sm bg-linear-to-br from-[#7EC8E3] to-[#3E7EC9]" aria-hidden="true">🔀</span>
              <p className="m-0 mt-3 text-[26px] font-black leading-none" style={{ ...nunito, color: !orderKnown ? "#8A94A0" : orderCorrect ? "#4E9A46" : "#D9534F" }}>
                {!orderKnown ? "—" : orderCorrect ? "✓" : "✗"}
              </p>
              <p className="m-0 mt-1 text-[12.5px] font-bold text-[#7A8696] dark:text-[#8AA6C4]" style={quicksand}>Word order</p>
              <p className="m-0 mt-2.5 text-[11px] text-[#8A94A0] dark:text-[#7A8CA0] leading-snug" style={quicksand}>{expectedOrder}</p>
            </div>
          </div>

          <div>
            <h3 className="m-0 mb-3 text-[19px] font-black italic text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              Alternative solutions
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
      <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={onRetry}
          className="rounded-full bg-transparent border-2 border-[#D5DAE0] dark:border-[#3A5A7A] px-7 py-3 text-[15px] font-extrabold text-[#7A8696] dark:text-[#8AA6C4] cursor-pointer hover:border-[#8A94A0] hover:text-[#4A5568] dark:hover:border-[#5E7A9A] dark:hover:text-[#C4D2E0] transition-colors"
          style={nunito}
        >
          ← Try again
        </button>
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
function PromptArt({ art }) {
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
