import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { appConfig } from "@/lib/config";

export type KnowledgeSection = {
  title: string;
  body: string;
};

const MIN_HEADING_SECTIONS = 2;
const MIN_SECTION_BODY = 20;

const llmSectionsSchema = z.object({
  sections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        body: z.string().trim().min(1),
      }),
    )
    .min(1),
});

/**
 * 按 Markdown 标题（# ~ ###）拆分。
 * 有效小节不足时返回空数组，交由 LLM 兜底。
 */
export function splitByMarkdownHeadings(markdown: string): KnowledgeSection[] {
  const text = markdown.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  const lines = text.split("\n");
  const headingRe = /^(#{1,3})\s+(.+?)\s*$/;
  const sections: KnowledgeSection[] = [];
  let currentTitle = "";
  let currentBody: string[] = [];

  const flush = () => {
    const body = currentBody.join("\n").trim();
    if (currentTitle && body.length >= MIN_SECTION_BODY) {
      sections.push({ title: currentTitle, body });
    }
    currentTitle = "";
    currentBody = [];
  };

  for (const line of lines) {
    const match = line.match(headingRe);
    if (match) {
      flush();
      currentTitle = match[2]!.trim();
      continue;
    }
    if (currentTitle) {
      currentBody.push(line);
    }
  }
  flush();

  if (sections.length >= MIN_HEADING_SECTIONS) {
    return sections;
  }
  return [];
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() || trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("LLM 未返回可解析的 JSON");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as unknown;
}

async function splitByLlm(markdown: string): Promise<KnowledgeSection[]> {
  if (!appConfig.llmApiKey) {
    throw new Error("文档标题结构不足，且未配置 LLM_API_KEY，无法自动拆分");
  }

  const model = new ChatOpenAI({
    apiKey: appConfig.llmApiKey,
    model: appConfig.llmModel,
    temperature: 0,
    configuration: appConfig.llmBaseUrl
      ? { baseURL: appConfig.llmBaseUrl }
      : undefined,
  });

  const prompt = `你是简历/个人资料结构化助手。请把下面 Markdown 拆成若干知识条目，便于招聘问答检索。

要求：
1. 按语义拆分，优先覆盖：基本信息/联系方式、技术栈、项目经历（每个项目可单独一条）、教育背景、自我评价、其他。
2. 只保留原文事实，不要编造。
3. 只输出 JSON，格式严格为：
{"sections":[{"title":"小节标题","body":"该节完整正文"}]}
4. title 简短明确；body 保持可读的纯文本或 Markdown。

文档内容：
---
${markdown}
---`;

  const response = await model.invoke(prompt);
  const content =
    typeof response.content === "string"
      ? response.content
      : Array.isArray(response.content)
        ? response.content
            .map((part) =>
              typeof part === "string"
                ? part
                : part && typeof part === "object" && "text" in part
                  ? String((part as { text?: unknown }).text ?? "")
                  : "",
            )
            .join("")
        : String(response.content ?? "");

  const parsed = llmSectionsSchema.parse(extractJsonObject(content));
  return parsed.sections.map((section) => ({
    title: section.title,
    body: section.body,
  }));
}

/**
 * 标题优先拆分；有效标题小节不足时用 LLM 兜底。
 * 两者都失败时，整篇作为单条。
 */
export async function splitMarkdownDocument(
  markdown: string,
  fallbackTitle: string,
): Promise<{ sections: KnowledgeSection[]; strategy: "headings" | "llm" | "whole" }> {
  const text = markdown.replace(/\r\n/g, "\n").trim();
  if (!text) {
    throw new Error("Markdown 内容为空");
  }

  const byHeadings = splitByMarkdownHeadings(text);
  if (byHeadings.length > 0) {
    return { sections: byHeadings, strategy: "headings" };
  }

  try {
    const byLlm = await splitByLlm(text);
    if (byLlm.length > 0) {
      return { sections: byLlm, strategy: "llm" };
    }
  } catch (error) {
    console.error("llm markdown split failed", error);
    // fall through to whole-document
  }

  return {
    sections: [{ title: fallbackTitle, body: text }],
    strategy: "whole",
  };
}
