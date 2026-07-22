import type { ChatApiMessage, Citation } from "@/lib/chat-types";

type StreamHandlers = {
  onMeta?: (meta: {
    refused: boolean;
    citations: Citation[];
    hitCount: number;
    topScore: number;
  }) => void;
  onToken?: (text: string) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
};

function parseSseChunk(buffer: string) {
  const events: Array<{ event: string; data: string }> = [];
  const parts = buffer.split("\n\n");
  const rest = parts.pop() ?? "";

  for (const part of parts) {
    const lines = part.split("\n");
    let event = "message";
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length > 0) {
      events.push({ event, data: dataLines.join("\n") });
    }
  }

  return { events, rest };
}

export async function streamChat(
  messages: ChatApiMessage[],
  handlers: StreamHandlers,
  signal?: AbortSignal,
) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    let message = `请求失败（${response.status}）`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json.error) message = json.error;
    } catch {
      // ignore
    }
    handlers.onError?.(message);
    return;
  }

  if (!response.body) {
    handlers.onError?.("浏览器不支持流式响应");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parsed = parseSseChunk(buffer);
    buffer = parsed.rest;

    for (const item of parsed.events) {
      let payload: unknown = null;
      try {
        payload = JSON.parse(item.data);
      } catch {
        continue;
      }

      if (item.event === "meta") {
        const meta = payload as {
          refused: boolean;
          citations: Citation[];
          hitCount: number;
          topScore: number;
        };
        handlers.onMeta?.(meta);
      } else if (item.event === "token") {
        const token = payload as { text?: string };
        if (token.text) handlers.onToken?.(token.text);
      } else if (item.event === "done") {
        handlers.onDone?.();
      } else if (item.event === "error") {
        const err = payload as { message?: string };
        handlers.onError?.(err.message || "问答失败");
      }
    }
  }

  if (buffer.trim()) {
    const parsed = parseSseChunk(`${buffer}\n\n`);
    for (const item of parsed.events) {
      try {
        const payload = JSON.parse(item.data) as { text?: string; message?: string };
        if (item.event === "token" && payload.text) handlers.onToken?.(payload.text);
        if (item.event === "error") handlers.onError?.(payload.message || "问答失败");
        if (item.event === "done") handlers.onDone?.();
      } catch {
        // ignore trailing junk
      }
    }
  }
}
