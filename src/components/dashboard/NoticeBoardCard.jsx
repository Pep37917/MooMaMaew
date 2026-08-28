import { useState } from "react";

const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Notice Board — shows a release note, with a version-pill row (reusing the same
 * active/inactive pill treatment as ReviewsAccuracyCard's range selector) letting
 * the user browse any past entry in `notices`, not just the newest.
 * notices: [{ id, version, date, items: string[] }] — ordered newest-first.
 * onVisitArticles — placeholder handler, wire to the real /articles route later.
 */
export default function NoticeBoardCard({ notices, onVisitArticles }) {
  const [selectedId, setSelectedId] = useState(notices[0]?.id);
  const selected = notices.find((n) => n.id === selectedId) ?? notices[0];

  return (
    <section className="relative flex flex-col rounded-[20px] overflow-hidden">

        {/* ── header band ── */}
        <div className="relative flex items-center gap-3 bg-gradient-to-r from-[#BFE4F0] to-[#D9F1F8] dark:from-[#14303E] dark:to-[#10222E] px-6 py-3 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 140 100" className="pointer-events-none absolute -top-4 -right-4 w-36 h-24 opacity-40 dark:opacity-20">
            <path d="M10 70 Q40 20 90 30 Q130 38 130 10" fill="none" stroke="#3388AA" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 9" />
          </svg>
          <span className="relative flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#2F7A9E] dark:text-[#7BC9E2]">
            <MegaphoneIcon className="w-5.5 h-5.5" />
          </span>
          <div className="relative">
            <h2 className="m-0 text-[23px] font-black text-[#12384A] dark:text-[#DFF0F6]" style={nunito}>
              Notice Board
            </h2>
            <p className="m-0 text-[13px] italic text-[#3E5A64] dark:text-[#A9C4CE]" style={quicksand}>
              Don&rsquo;t miss our latest news!
            </p>
          </div>
        </div>

        {/* ── body — just the latest entry ── */}
        <div className="relative bg-[#E8F7FB] dark:bg-[#10222E] px-6 py-5 transition-colors duration-300 overflow-hidden">
          <svg aria-hidden="true" viewBox="0 0 80 80" className="pointer-events-none absolute -bottom-6 -right-6 w-24 h-24 opacity-30 dark:opacity-15">
            <circle cx="40" cy="40" r="38" fill="none" stroke="#3388AA" strokeWidth="2" strokeDasharray="3 7" />
          </svg>
          {/* version pill row — pick any past release to browse its notes */}
          {notices.length > 1 && (
            <div className="relative flex flex-wrap gap-2 mb-3">
              {notices.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className={`
                    rounded-full px-3 py-1 text-[12.5px] font-bold cursor-pointer transition-colors duration-200 border-none
                    ${selected?.id === n.id
                      ? "bg-white dark:bg-[#0F1E35] text-[#12384A] dark:text-[#DFF0F6] shadow-sm"
                      : "bg-transparent text-[#5A7A88] dark:text-[#8AAAB8] hover:text-[#12384A] dark:hover:text-[#DFF0F6]"}
                  `}
                  style={quicksand}
                >
                  v{n.version}
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div key={selected.id} className="relative" style={{ animation: "mmm-fade 0.2s ease both" }}>
              <span className="block mb-2 text-[12px] font-semibold text-[#5A7A88] dark:text-[#8AAAB8]" style={quicksand}>
                {selected.date}
              </span>
              <ul className="m-0 pl-0 list-none flex flex-col gap-1.5">
                {selected.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-[14px] text-[#1E3540] dark:text-[#C9DEE6]" style={quicksand}>
                    <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-linear-to-r from-[#3388AA] to-[#5FAEC9] shrink-0" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={onVisitArticles}
            className="
              mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border-none cursor-pointer
              bg-white dark:bg-[#0F1E35] px-4 py-2.5 text-[14px] font-extrabold
              text-[#12384A] dark:text-[#DFF0F6] shadow-sm
              transition-all duration-200
              hover:bg-[#3388AA] hover:text-white dark:hover:bg-[#1A5A70]
            "
            style={nunito}
          >
            Read our Articles <span aria-hidden="true">→</span>
          </button>
        </div>
    </section>
  );
}

function MegaphoneIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M3 10v4a1 1 0 0 0 1 1h2l1 5h2l-1-5h2l8 4V6l-8 4H4a1 1 0 0 0-1 1Z" fill="currentColor" />
      <path d="M19 9a4 4 0 0 1 0 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
