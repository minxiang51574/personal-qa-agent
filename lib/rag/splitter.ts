import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 800,
  chunkOverlap: 100,
});

/**
 * 短文本整块保留；长文本按 LangChain TextSplitter 切分。
 */
export async function splitKnowledgeBody(body: string): Promise<string[]> {
  const text = body.trim();
  if (!text) return [];
  if (text.length <= 800) return [text];
  return splitter.splitText(text);
}
