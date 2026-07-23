"use client";

import { suggestedQuestions } from "@/content/suggested-questions";

export function SuggestedQuestions({
  disabled,
  onSelect,
}: {
  disabled?: boolean;
  onSelect: (question: string) => void;
}) {
  return (
    <div className="flex max-w-2xl flex-wrap justify-center gap-2.5">
      {suggestedQuestions.map((question) => (
        <button
          key={question}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(question)}
          className="cursor-pointer rounded-2xl bg-[#e5e7eb] px-3.5 py-2 text-left text-[13px] leading-5 text-[#3c4048] transition hover:bg-[#d4d7dd] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {question}
        </button>
      ))}
    </div>
  );
}
