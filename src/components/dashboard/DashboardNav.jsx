import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

// `to` routes the link; leave it off for a destination that doesn't exist yet — the
// pill renders the same but sits inert until the route is added here.
const LINKS = [
  { label: "Clusters", to: "/clusters" },
  { label: "Articles" },
  { label: "Help" },
];

export default function DashboardNav() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef(null);

  // Only listen while the dropdown is actually open — this used to stay
  // subscribed for the component's whole life, running a hit-test on every
  // mousedown anywhere on the page even with nothing open.
  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <nav className="mb-[clamp(32px,6vh,52px)]">
      <div className="flex items-center justify-between">

        {/* Logo */}
        <Link
          to="/"
          className="text-[#7BC74D] no-underline text-[30px] font-black tracking-tight"
          style={{ fontFamily: "'Nunito',sans-serif" }}
        >
          MooMaMaew
        </Link>

        {/* Desktop nav */}
        <div className="mmm-desktop-nav flex items-center gap-3.5">

          {/* Nav pill buttons */}
          {LINKS.map(({ label, to }) => {
            const cls = `
                bg-[#E2E6EC] dark:bg-[#1C2E48]
                text-[#3A4658] dark:text-[#D6E2F0]
                no-underline inline-block
                border-none rounded-full
                px-5.5 py-2.25
                text-[15px] font-semibold cursor-pointer
                transition-colors duration-200
                hover:bg-[#7BC74D] hover:text-white
              `;
            return to ? (
              <Link key={label} to={to} className={cls} style={{ fontFamily: "'Quicksand',sans-serif" }}>
                {label}
              </Link>
            ) : (
              <button key={label} className={cls} style={{ fontFamily: "'Quicksand',sans-serif" }}>
                {label}
              </button>
            );
          })}

          {/* Avatar + dropdown */}
          <div ref={ref} className="relative">
            <button
              onClick={() => setOpen(o => !o)}
              aria-label="Account menu"
              className="
                w-13 h-13 rounded-full p-0 overflow-hidden
                border-2 border-[#E2E8F0] dark:border-[#243A56]
                bg-linear-to-br from-[#7BC74D] to-[#A8E06C]
                flex items-center justify-center
                text-white text-[20px] font-black
                shadow-[0_2px_10px_rgba(123,199,77,0.4)]
                cursor-pointer
              "
              style={{ fontFamily: "'Nunito',sans-serif" }}
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </button>

            {/* Dropdown menu */}
            {open && (
              <div className="
                absolute right-0 top-15 z-50 min-w-45
                bg-white dark:bg-[#16263E]
                border border-[#E2E8F0] dark:border-[#243A56]
                rounded-[14px] p-2
                shadow-[0_12px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.55)]
                animate-[mmm-fade_0.15s_ease]
              ">
                {/* User info */}
                <div className="px-3 pt-2 pb-2.5 mb-1.5 border-b border-[#E2E8F0] dark:border-[#243A56]">
                  <div
                    className="text-[14px] font-extrabold text-[#1A202C] dark:text-[#F0F6FC]"
                    style={{ fontFamily: "'Nunito',sans-serif" }}
                  >
                    {user?.name}
                  </div>
                  <div
                    className="text-[12px] text-[#7A8696] dark:text-[#8AA6C4] truncate"
                    style={{ fontFamily: "'Quicksand',sans-serif" }}
                  >
                    {user?.email}
                  </div>
                </div>

                {/* View Profile */}
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="
                    block w-full text-left no-underline
                    px-3 py-2.5 rounded-lg mb-0.5
                    text-[14px] font-bold text-[#3A4658] dark:text-[#D6E2F0]
                    hover:bg-[#F0F3F6] dark:hover:bg-white/5
                    transition-colors duration-150
                  "
                  style={{ fontFamily: "'Quicksand',sans-serif" }}
                >
                  View Profile
                </Link>

                {/* Sign out */}
                <button
                  onClick={signOut}
                  className="
                    w-full text-left bg-transparent border-none cursor-pointer
                    px-3 py-2.5 rounded-lg
                    text-[14px] font-bold text-[#E05252] dark:text-[#FCA5A5]
                    hover:bg-[#FDE3E3] dark:hover:bg-[rgba(248,113,113,0.12)]
                    transition-colors duration-150
                  "
                  style={{ fontFamily: "'Quicksand',sans-serif" }}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Hamburger — shown below 768px (see GlobalStyles .mmm-hamburger rule) */}
        <button
          onClick={() => setMenuOpen(o => !o)}
          aria-label="Toggle menu"
          className="mmm-hamburger hidden flex-col gap-1.5 bg-transparent border-none cursor-pointer p-1"
        >
          {[0, 1, 2].map(i => (
            <span
              key={i}
              className="block w-6 h-0.5 rounded bg-[#3A4658] dark:bg-[#D6E2F0] transition-transform duration-300"
              style={{
                transform: menuOpen
                  ? i === 0 ? "rotate(45deg) translate(5px,5px)" : i === 2 ? "rotate(-45deg) translate(5px,-5px)" : "none"
                  : "none",
                opacity: menuOpen && i === 1 ? 0 : 1,
              }}
            />
          ))}
        </button>
      </div>

      {/* Mobile menu panel */}
      {menuOpen && (
        <div className="
          flex flex-col items-stretch gap-3 mt-4 p-4
          bg-white dark:bg-[#101E33]
          rounded-2xl border border-[#E2E8F0] dark:border-[#243A56]
          shadow-[0_8px_28px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.4)]
        " style={{ animation: "mmm-fade 0.2s ease" }}>
          {LINKS.map(({ label, to }) => {
            const cls = `
                bg-[#E2E6EC] dark:bg-[#1C2E48]
                text-[#3A4658] dark:text-[#D6E2F0]
                no-underline text-center
                border-none rounded-xl py-2.5
                text-[15px] font-semibold cursor-pointer
                transition-colors duration-200
                hover:bg-[#7BC74D] hover:text-white
              `;
            return to ? (
              <Link
                key={label}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={cls}
                style={{ fontFamily: "'Quicksand',sans-serif" }}
              >
                {label}
              </Link>
            ) : (
              <button key={label} className={cls} style={{ fontFamily: "'Quicksand',sans-serif" }}>
                {label}
              </button>
            );
          })}

          <div className="flex items-center gap-3 mt-1 pt-3 border-t border-[#E2E8F0] dark:border-[#243A56]">
            <div
              className="w-10 h-10 shrink-0 rounded-full bg-linear-to-br from-[#7BC74D] to-[#A8E06C] flex items-center justify-center text-white text-[16px] font-black"
              style={{ fontFamily: "'Nunito',sans-serif" }}
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-extrabold text-[#1A202C] dark:text-[#F0F6FC] truncate" style={{ fontFamily: "'Nunito',sans-serif" }}>
                {user?.name}
              </div>
              <div className="text-[12px] text-[#7A8696] dark:text-[#8AA6C4] truncate" style={{ fontFamily: "'Quicksand',sans-serif" }}>
                {user?.email}
              </div>
            </div>
          </div>

          <Link
            to="/profile"
            onClick={() => setMenuOpen(false)}
            className="
              w-full text-center no-underline
              border border-[#E2E8F0] dark:border-[#243A56] rounded-xl py-2.5
              text-[14px] font-bold text-[#3A4658] dark:text-[#D6E2F0]
              hover:bg-[#F0F3F6] dark:hover:bg-white/5
              transition-colors duration-150
            "
            style={{ fontFamily: "'Quicksand',sans-serif" }}
          >
            View Profile
          </Link>

          <button
            onClick={() => { signOut(); setMenuOpen(false); }}
            className="
              w-full text-center bg-transparent cursor-pointer
              border border-[#E2E8F0] dark:border-[#243A56] rounded-xl py-2.5
              text-[14px] font-bold text-[#E05252] dark:text-[#FCA5A5]
              hover:bg-[#FDE3E3] dark:hover:bg-[rgba(248,113,113,0.12)]
              transition-colors duration-150
            "
            style={{ fontFamily: "'Quicksand',sans-serif" }}
          >
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
