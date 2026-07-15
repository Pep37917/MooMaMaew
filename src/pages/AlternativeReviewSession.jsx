import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import DictionaryPage, { DICTIONARY } from "./DictionaryPage.jsx";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

// ── placeholder prompt queue (replace with API fetch) ──
// e.g. useEffect(() => { fetch("/api/alt-reviews/next").then(r => r.json()).then(setPrompt) }, [])
// `art` keys into ART below — swap for real image URLs once the backend serves them.
// `words` are the sentence's target *categories* (noun/adjective/slang…), each with a
// pool of `accepted` words — any one of them fills the slot, so e.g. either "green" or
// "big" satisfies the Adjective box, and slang like "โคตร" fills the Slang box the same
// way "มาก" would. Matching is substring-based, so word order doesn't matter.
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
  onFinish = () => console.log("→ Alternative Review result page (built later)"),
  onGiveUp = () => console.log("→ skip to the answer reveal (built later)"),
}) {
  const { user } = useAuth();
  const [dictId, setDictId] = useState(null);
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

        {/* key on prompt id → all sentence/tracker state resets when the queue advances */}
        <SandboxCard key={prompt.id} prompt={prompt} onOpenWord={setDictId} onFinish={onFinish} onGiveUp={onGiveUp} />
      </div>

      {dictId && <DictionaryPage entryId={dictId} onBack={() => setDictId(null)} />}
    </>
  );
}

function SandboxCard({ prompt, onOpenWord, onFinish, onGiveUp }) {
  const [value, setValue] = useState("");
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [litKey, setLitKey] = useState(null);
  const [shiftLock, setShiftLock] = useState(false); // sticky — tapped ⇧ on screen
  const [shiftHeld, setShiftHeld] = useState(false); // momentary — physical Shift held
  const inputRef = useRef(null);
  const flashTimer = useRef(null);
  const shifted = shiftLock || shiftHeld;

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

  // Each category slot is filled by whichever of its accepted words appears first
  // in the sentence; the category itself (not the specific word) drives the slot's color.
  const matched = prompt.words.map((cat) => cat.accepted.find((w) => value.includes(w.thai)) ?? null);
  const matchedCount = matched.filter(Boolean).length;
  const firstUnmatched = matched.findIndex((m) => !m);
  const allMatched = matchedCount === prompt.words.length;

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
            <h2 className="m-0 mb-5 text-center text-[clamp(22px,3.2vw,30px)] font-black text-[#1A202C] dark:text-[#F0F6FC]" style={nunito}>
              How would you describe this image?
            </h2>

            <input
              ref={inputRef}
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              onKeyUp={onKeyUp}
              placeholder="Describe it in Thai…"
              className="w-full max-w-[560px] mx-auto block rounded-2xl border-2 border-[#E2E8F0] dark:border-[#243A56] bg-[#F7F9FA] dark:bg-[#0F1E35] outline-none focus:border-[#7BC74D] transition-colors px-6 py-4 text-[18px] text-center text-[#2D3748] dark:text-[#E8F0F8] placeholder:text-[#A5B0BC] dark:placeholder:text-[#5E7290]"
              style={quicksand}
            />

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
                {matchedCount}/{prompt.words.length}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {prompt.words.map((cat, i) => {
                const match = matched[i];
                const isNext = i === firstUnmatched;
                const dictValid = match && !!DICTIONARY[match.id];
                return (
                  <div
                    key={cat.id}
                    className="flex items-center gap-3 rounded-2xl bg-[#F0F3F6] dark:bg-[#0F1E35] border border-[#E2E8F0] dark:border-[#243A56] px-4 py-3 min-h-[68px]"
                  >
                    {match ? (
                      <>
                        {/* category tag only pops up once the word behind it is actually typed —
                            it stays hidden on the grey/teaser states so it never gives the answer away */}
                        <span
                          className="shrink-0 rounded-full bg-[#8A94A8] dark:bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white dark:text-[#D6E2F0]"
                          style={{ ...quicksand, animation: "mmm-pop 0.4s cubic-bezier(.34,1.56,.64,1) both" }}
                        >
                          {cat.category}
                        </span>
                        <span
                          key={`${cat.id}-filled`}
                          className="rounded-xl px-5 py-2 text-[20px] font-black text-white shadow-sm"
                          style={{ ...nunito, background: cat.color, animation: "mmm-pop 0.45s cubic-bezier(.34,1.56,.64,1) both" }}
                        >
                          {match.thai}
                        </span>
                        <span className="text-[17px] font-bold text-[#5A6A70] dark:text-[#9FB6C0]" style={quicksand}>
                          {match.en}
                        </span>
                        <button
                          onClick={() => dictValid && onOpenWord(match.id)}
                          disabled={!dictValid}
                          title={dictValid ? `Open “${match.thai}” in the dictionary` : `No dictionary entry for “${match.thai}” yet`}
                          aria-label={`Open ${match.en} in the dictionary`}
                          className={`ml-auto flex items-center justify-center w-10 h-10 rounded-full border-none shadow-sm transition-transform duration-200 ${
                            dictValid
                              ? "bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] cursor-pointer hover:translate-x-1"
                              : "bg-[#D5DAE0] dark:bg-white/10 text-white/70 dark:text-white/30 cursor-not-allowed"
                          }`}
                        >
                          <ArrowIcon className="w-5 h-5" />
                        </button>
                      </>
                    ) : isNext ? (
                      // teaser: the category's color peeks through so the user knows which
                      // slot is next, without giving away which specific word fills it
                      <span
                        className="rounded-xl w-24 h-10 opacity-60"
                        style={{ background: cat.color }}
                        aria-label={`Next: ${cat.category}`}
                      />
                    ) : (
                      <span className="rounded-xl w-24 h-10 bg-[#E2E8ED] dark:bg-white/10" aria-hidden="true" />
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
                  onClick={onFinish}
                  className="inline-flex items-center gap-2 rounded-full border-none cursor-pointer bg-[#1A202C] dark:bg-white text-white dark:text-[#1A202C] px-8 py-3.5 text-[15px] font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
                  style={nunito}
                >
                  Submit sentence <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              // escape hatch: stuck users skip straight to the answer reveal (built later)
              <div className="mt-7 flex justify-center">
                <button
                  onClick={onGiveUp}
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

function KeyboardIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 10h1.5M10 10h1.5M14 10h1.5M18 10h.01M6 14h.01M9 14h6M18 14h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
