// Shared "Continue →" split-pill button used across dashboard panels.
export default function ContinueButton({ onClick, label = "Continue", className = "" }) {
  return (
    <button
      onClick={onClick}
      className={`
        group inline-flex items-stretch p-0 border-none bg-transparent
        rounded-xl overflow-hidden cursor-pointer
        shadow-[0_2px_10px_rgba(0,0,0,0.08)]
        transition-all duration-200
        hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.14)]
        ${className}
      `}
    >
      <span
        className="bg-white dark:bg-[#0F1E35] text-[#2D3748] dark:text-[#E8F0F8] px-5 py-2 text-[15px] font-bold flex items-center"
        style={{ fontFamily: "'Quicksand',sans-serif" }}
      >
        {label}
      </span>
      <span
        className="
          bg-white dark:bg-[#0F1E35] text-[#2D3748] dark:text-[#E8F0F8]
          border-l border-[#E8ECF0] dark:border-[#243A56]
          px-3 flex items-center text-[17px]
          transition-transform duration-200 group-hover:translate-x-0.5
        "
        aria-hidden="true"
      >
        →
      </span>
    </button>
  );
}
