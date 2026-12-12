import React from "react";

export default function ExamLensLogo({ size = "md", showBadge = false }) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;
  const textClass =
    size === "sm"
      ? "text-base font-bold tracking-tight"
      : size === "lg"
        ? "text-2xl font-bold tracking-tight"
        : "text-lg font-bold tracking-tight";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="flex items-center justify-center rounded-xl bg-[#4F46E5] shadow-sm shrink-0"
        style={{ width: iconSize, height: iconSize }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(iconSize * 0.68)}
          height={Math.round(iconSize * 0.68)}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Hexagon outer frame */}
          <path
            d="M12 2.25L20.25 7V17L12 21.75L3.75 17V7L12 2.25Z"
            stroke="white"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Circuit nodes & AI lens core */}
          <circle cx="12" cy="12" r="2.75" stroke="white" strokeWidth="1.75" />
          <path
            d="M12 6.25V9.25M12 14.75V17.75M6.75 9.25L9.5 10.75M14.5 13.25L17.25 14.75M17.25 9.25L14.5 10.75M9.5 13.25L6.75 14.75"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="12" cy="6" r="1" fill="white" />
          <circle cx="12" cy="18" r="1" fill="white" />
          <circle cx="6.5" cy="9" r="1" fill="white" />
          <circle cx="17.5" cy="15" r="1" fill="white" />
        </svg>
      </div>

      <div className="flex items-center gap-2">
        <span className={`${textClass} text-[#0F172A]`}>
          Exam<span className="text-[#4F46E5]">Lens</span>
        </span>
        {showBadge && (
          <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#4F46E5] border border-[#E2DFFF]">
            AI
          </span>
        )}
      </div>
    </div>
  );
}
