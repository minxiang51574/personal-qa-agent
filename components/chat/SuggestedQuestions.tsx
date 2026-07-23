"use client";

import { suggestedQuestions } from "@/content/suggested-questions";

export function SuggestedQuestions({
  disabled,
  onSelect,
  variant = "hero",
}: {
  disabled?: boolean;
  onSelect: (question: string) => void;
  /** hero: 空态居中；inline: 输入框上方，单行放不下时折成最多两行 */
  variant?: "hero" | "inline";
}) {
  const isInline = variant === "inline";

  return (
    <div
      className={
        isInline
          ? "flex max-h-[4.75rem] flex-wrap content-start justify-start gap-2 overflow-hidden"
          : "flex max-w-2xl flex-wrap justify-center gap-2.5"
      }
    >
      {suggestedQuestions.map((question) => (
        <button
          key={question}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(question)}
          className={
            isInline
              ? "shrink-0 cursor-pointer rounded-full bg-[#eef0f3] px-3 py-1.5 text-left text-[12px] leading-4 text-[#3c4048] transition hover:bg-[#e2e5ea] disabled:cursor-not-allowed disabled:opacity-50"
              : "cursor-pointer rounded-2xl bg-[#e5e7eb] px-3.5 py-2 text-left text-[13px] leading-5 text-[#3c4048] transition hover:bg-[#d4d7dd] disabled:cursor-not-allowed disabled:opacity-50"
          }
        >
          {question}
        </button>
      ))}
    </div>
  );
}
