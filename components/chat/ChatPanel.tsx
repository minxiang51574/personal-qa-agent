"use client";

import { useRef, useState } from "react";
import { ChatInput } from "@/components/chat/ChatInput";
import { MessageList } from "@/components/chat/MessageList";
import { SuggestedQuestions } from "@/components/chat/SuggestedQuestions";
import { profile } from "@/content/profile";
import { streamChat } from "@/lib/chat-client";
import type { ChatApiMessage, ChatMessage } from "@/lib/chat-types";

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const isEmpty = messages.length === 0;

  const sendQuestion = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: question,
    };
    const assistantId = createId();
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      pending: true,
      citations: [],
    };

    const nextMessages = [...messages, userMessage, assistantMessage];
    setMessages(nextMessages);
    setBusy(true);

    const historyPayload: ChatApiMessage[] = nextMessages
      .filter((message) => message.id !== assistantId)
      .map((message) => ({
        role: message.role,
        content: message.content,
      }));

    try {
      await streamChat(
        historyPayload,
        {
          onMeta: (meta) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      refused: meta.refused,
                      citations: meta.citations ?? [],
                    }
                  : message,
              ),
            );
          },
          onToken: (token) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      content: `${message.content}${token}`,
                      pending: false,
                    }
                  : message,
              ),
            );
          },
          onDone: () => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, pending: false }
                  : message,
              ),
            );
          },
          onError: (error) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      pending: false,
                      error,
                      content:
                        message.content ||
                        "回答失败，请稍后重试或检查服务端配置。",
                    }
                  : message,
              ),
            );
          },
        },
        controller.signal,
      );
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                pending: false,
                error: error instanceof Error ? error.message : "请求失败",
                content: message.content || "回答失败，请稍后重试。",
              }
            : message,
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--background)]">
      <header className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6">
        <div className="w-16" />
        {/* <div className="flex w-16 justify-end">
          <a
            href="/admin/login"
            className="rounded-full px-2 py-1 text-xs text-[var(--muted)] transition hover:bg-black/5 hover:text-[#1f2329]"
          >
            管理
          </a>
        </div> */}
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col overflow-y-auto px-4 pt-2 sm:px-6">
        {isEmpty ? (
          <section className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 pb-8 text-center">
            <div className="space-y-3">
              {/* <p className="text-sm text-[var(--muted)]">{profile.productName}</p> */}
              <h1 className="text-[28px] font-semibold tracking-tight text-[#1f2329] sm:text-[32px]">
                {profile.greeting}
              </h1>
              <p className="mx-auto max-w-xl text-sm leading-6 text-[var(--muted)]">
                {profile.summary}
              </p>
            </div>
            <SuggestedQuestions disabled={busy} onSelect={sendQuestion} />
          </section>
        ) : (
          <section className="py-4 pb-6">
            <MessageList messages={messages} />
          </section>
        )}
      </main>

      <section className="shrink-0 bg-[var(--background)] pb-5 pt-2">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2.5 px-4 sm:px-6">
          {!isEmpty ? (
            <SuggestedQuestions
              variant="inline"
              disabled={busy}
              onSelect={sendQuestion}
            />
          ) : null}
          <ChatInput disabled={busy} onSend={sendQuestion} />
        </div>
      </section>
    </div>
  );
}
