"use client";

import { useEffect, useRef, useState } from "react";

export function ChatInput({
  disabled,
  onSend,
}: {
  disabled?: boolean;
  onSend: (text: string) => void;
}) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
  };

  return (
    <form
      className="rounded-[28px] bg-white px-4 pb-3 pt-3.5 shadow-[var(--shadow-input)] ring-1 ring-black/[0.04]"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
        disabled={disabled}
        placeholder="发消息，了解候选人的经历与能力…"
        className="max-h-40 min-h-[28px] w-full resize-none bg-transparent px-1 text-[15px] leading-7 text-[#1f2329] outline-none placeholder:text-[#9aa0a6] disabled:opacity-60"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="truncate text-xs text-[var(--muted)]">
          回答基于公开知识库 · Enter 发送
        </p>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="inline-flex h-9 min-w-16 items-center justify-center rounded-full bg-[#1f2329] px-4 text-sm font-medium text-white transition hover:bg-[#3c4048] disabled:cursor-not-allowed disabled:bg-[#c9cdd3]"
        >
          发送
        </button>
      </div>
    </form>
  );
}
