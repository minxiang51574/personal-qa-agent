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
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-3">
        <p className="text-sm tracking-wide text-zinc-500">personal-qa-agent</p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          {profile.name}
        </h1>
        <p className="text-base text-zinc-600">{profile.headline}</p>
        <p className="text-sm leading-7 text-zinc-600">{profile.summary}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-zinc-700">推荐问题</h2>
        <SuggestedQuestions disabled={busy} onSelect={sendQuestion} />
      </section>

      <section className="min-h-[280px] flex-1">
        <MessageList messages={messages} />
      </section>

      <section className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-zinc-50/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <ChatInput disabled={busy} onSend={sendQuestion} />
        <p className="mt-2 text-xs text-zinc-500">
          回答基于公开知识库检索；若资料不足会明确说明，而不是编造经历。
          {" · "}
          <a href="/admin/login" className="underline hover:text-zinc-800">
            管理后台
          </a>
        </p>
      </section>
    </div>
  );
}
