"use client";

import type { ChatMessage } from "@/lib/chat-types";

export function MessageList({ messages }: { messages: ChatMessage[] }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-1">
      {messages.map((message) => {
        const isUser = message.role === "user";
        return (
          <div
            key={message.id}
            className={`flex ${isUser ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[92%] px-4 py-3 text-[15px] leading-7 sm:max-w-[80%] ${
                isUser
                  ? "rounded-[22px] bg-[#1f2329] text-white"
                  : "rounded-[22px] bg-white text-[#1f2329] shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/5"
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
