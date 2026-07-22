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
    <div className="flex flex-wrap gap-2">
      {suggestedQuestions.map((question) => (
        <button
          key={question}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(question)}
          className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-left text-sm text-zinc-700 transition hover:border-zinc-500 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {question}
        </button>
      ))}
    </div>
  );
}
