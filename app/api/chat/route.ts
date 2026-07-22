import { z } from "zod";
import {
  getLastUserQuestion,
  prepareChat,
  writeChatLog,
} from "@/lib/rag/chat";

export const runtime = "nodejs";
export const maxDuration = 60;

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
});

const bodySchema = z.object({
  messages: z.array(messageSchema).min(1),
});

function sseEncode(event: string, data: unknown) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  let question = "";

  try {
    const body = bodySchema.parse(await request.json());
    question = getLastUserQuestion(body.messages);
    const history = body.messages.slice(0, -1);

    const prepared = await prepareChat(question, history);

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        const push = (event: string, data: unknown) => {
          controller.enqueue(encoder.encode(sseEncode(event, data)));
        };

        try {
          if (prepared.refused) {
            push("meta", {
              refused: true,
              citations: [],
              hitCount: 0,
              topScore: prepared.topScore,
            });
            push("token", { text: prepared.refusalText });
            push("done", { ok: true });
            await writeChatLog({
              question,
              hitCount: 0,
              refused: true,
            });
            controller.close();
            return;
          }

          push("meta", {
            refused: false,
            citations: prepared.citations,
            hitCount: prepared.hitCount,
            topScore: prepared.topScore,
          });

          const llmStream = await prepared.model.stream(prepared.messages);
          for await (const chunk of llmStream) {
            const text = prepared.extractText(chunk.content);
            if (text) {
              push("token", { text });
            }
          }

          push("done", { ok: true });
          await writeChatLog({
            question,
            hitCount: prepared.hitCount,
            refused: false,
          });
          controller.close();
        } catch (error) {
          console.error("chat stream failed", error);
          const message =
            error instanceof Error ? error.message : "Chat stream failed";
          push("error", { message });
          await writeChatLog({
            question,
            hitCount: prepared.hitCount,
            refused: prepared.refused,
            error: message,
          });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("chat failed", error);
    const message =
      error instanceof Error ? error.message : "Failed to process chat";

    if (question) {
      await writeChatLog({
        question,
        hitCount: 0,
        refused: false,
        error: message,
      });
    }

    if (error instanceof z.ZodError) {
      return Response.json({ error: "Invalid chat payload" }, { status: 400 });
    }

    return Response.json({ error: message }, { status: 500 });
  }
}
