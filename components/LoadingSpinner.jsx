import React from "react";

export default function LoadingSpinner({
  label = "Loading...",
  size = "md",
  fullScreen = false,
}) {
  const dims =
    size === "sm"
      ? "h-4 w-4 border-2"
      : size === "lg"
        ? "h-10 w-10 border-[3px]"
        : "h-6 w-6 border-2";

  const content = (
    <div className="flex flex-col items-center justify-center gap-3 text-center">
      <div
        className={`${dims} animate-spin rounded-full border-[#E2E8F0] border-t-[#4F46E5]`}
        role="status"
        aria-label={label}
      />
      {label && <p className="text-sm font-medium text-[#475569]">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-[320px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-8">
        {content}
      </div>
    );
  }

  return content;
}
