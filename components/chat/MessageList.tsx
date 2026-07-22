"use client";

import type { ChatMessage } from "@/lib/chat-types";

export function MessageList({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-4 py-8 text-center text-sm text-zinc-500">
        点击下方推荐问题，或直接输入你想了解的内容。
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const isUser = message.role === "user";
        return (
          <div
            key={message.id}
            className={`flex ${isUser ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-7 sm:max-w-[80%] ${
                isUser
                  ? "bg-zinc-900 text-zinc-50"
                  : "border border-zinc-200 bg-white text-zinc-800 shadow-sm"
              }`}
            >
              <p className="whitespace-pre-wrap">
                {message.content || (message.pending ? "正在思考…" : "")}
              </p>
              {message.error ? (
                <p className="mt-2 text-xs text-red-600">{message.error}</p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
