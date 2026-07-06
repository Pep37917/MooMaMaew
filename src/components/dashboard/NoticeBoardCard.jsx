const nunito = { fontFamily: "'Nunito',sans-serif" };
const quicksand = { fontFamily: "'Quicksand',sans-serif" };

/**
 * Notice Board — shows just the latest release note plus a link to the full blog.
 * notices: [{ id, version, date, items: string[] }] — only notices[0] (the newest) is shown.
 * onVisitBlog — placeholder handler, wire to the real /blog route later.
 */
export default function NoticeBoardCard({ notices, onVisitBlog }) {
  const latest = notices[0];

  return (
    <section className="relative flex flex-col rounded-[28px] overflow-hidden">

        {/* ── header band ── */}
        <div className="flex items-center gap-3 bg-gradient-to-r from-[#BFE4F0] to-[#D9F1F8] dark:from-[#14303E] dark:to-[#10222E] px-6 py-3 transition-colors duration-300">
          <span className="flex w-11 h-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0F1E35] shadow-sm text-[#2F7A9E] dark:text-[#7BC9E2]">
            <MegaphoneIcon className="w-5.5 h-5.5" />
          </span>
          <div>
            <h2 className="m-0 text-[23px] font-black text-[#12384A] dark:text-[#DFF0F6]" style={nunito}>
              Notice Board
            </h2>
            <p className="m-0 text-[13px] italic text-[#3E5A64] dark:text-[#A9C4CE]" style={quicksand}>
              Don&rsquo;t miss our latest news!
            </p>
          </div>
        </div>

        {/* ── body — just the latest entry ── */}
        <div className="bg-[#E8F7FB] dark:bg-[#10222E] px-6 py-5 transition-colors duration-300">
          {latest && (
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[13px] font-black bg-linear-to-r from-[#3388AA] to-[#5FAEC9] text-white"
                  style={nunito}
                >
                  v{latest.version}
                </span>
                <span className="text-[12px] font-semibold text-[#5A7A88] dark:text-[#8AAAB8]" style={quicksand}>
                  {latest.date}
                </span>
              </div>
              <ul className="m-0 pl-4 list-disc marker:text-[#3388AA]/60 dark:marker:text-[#7BC9E2]/60">
                {latest.items.map((item, j) => (
                  <li key={j} className="text-[14px] text-[#1E3540] dark:text-[#C9DEE6]" style={quicksand}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={onVisitBlog}
            className="
              mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border-none cursor-pointer
              bg-white dark:bg-[#0F1E35] px-4 py-2.5 text-[14px] font-extrabold
              text-[#12384A] dark:text-[#DFF0F6] shadow-sm
              transition-all duration-200
              hover:bg-[#3388AA] hover:text-white dark:hover:bg-[#1A5A70]
            "
            style={nunito}
          >
            Visit our Blog <span aria-hidden="true">→</span>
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
