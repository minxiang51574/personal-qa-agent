import { ChatOpenAI } from "@langchain/openai";
import { appConfig } from "@/lib/config";
import { prisma } from "@/lib/db";
import { retrieveChunks } from "@/lib/rag/retriever";
import {
  REFUSAL_TEXT,
  buildChatMessages,
  toCitations,
  type ChatTurn,
} from "@/lib/rag/prompt";

export type Citation = ReturnType<typeof toCitations>[number];

export type ChatRequestInput = {
  messages: ChatTurn[];
};

function getChatModel() {
  if (!appConfig.llmApiKey) {
    throw new Error("LLM_API_KEY is required for chat");
  }

  return new ChatOpenAI({
    apiKey: appConfig.llmApiKey,
    model: appConfig.llmModel,
    temperature: 0.2,
    configuration: appConfig.llmBaseUrl
      ? { baseURL: appConfig.llmBaseUrl }
      : undefined,
  });
}

function extractText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text?: unknown }).text ?? "");
        }
        return "";
      })
      .join("");
  }
  return "";
}

export function getLastUserQuestion(messages: ChatTurn[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg?.role === "user" && msg.content.trim()) {
      return msg.content.trim();
    }
  }
  throw new Error("Missing user question");
}

export async function writeChatLog(input: {
  question: string;
  hitCount: number;
  refused: boolean;
  error?: string;
}) {
  try {
    await prisma.chatLog.create({
      data: {
        question: input.question,
        hitCount: input.hitCount,
        refused: input.refused,
        error: input.error,
      },
    });
  } catch (error) {
    console.error("failed to write chat log", error);
  }
}

/**
 * 执行检索；若拒答则返回模板文案，否则返回可流式调用的模型与消息。
 */
export async function prepareChat(question: string, history: ChatTurn[]) {
  const retrieval = await retrieveChunks(question);
  const citations = toCitations(retrieval.chunks);

  if (retrieval.refused) {
    return {
      refused: true as const,
      citations: [] as Citation[],
      hitCount: 0,
      topScore: retrieval.topScore,
      refusalText: REFUSAL_TEXT,
    };
  }

  const model = getChatModel();
  const messages = buildChatMessages({
    question,
    chunks: retrieval.chunks,
    history,
  });

  return {
    refused: false as const,
    citations,
    hitCount: retrieval.chunks.length,
    topScore: retrieval.topScore,
    model,
    messages,
    extractText,
  };
}
