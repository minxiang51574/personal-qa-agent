import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { embedDocuments } from "@/lib/rag/embeddings";
import { splitKnowledgeBody } from "@/lib/rag/splitter";
import { clearAllChunks, insertChunks } from "@/lib/rag/vector-store";

export type ReindexResult = {
  itemCount: number;
  chunkCount: number;
  durationMs: number;
};

/**
 * 全量重建：仅索引公开知识条目。
 */
export async function reindexPublicKnowledge(): Promise<ReindexResult> {
  const started = Date.now();

  const items = await prisma.knowledgeItem.findMany({
    where: { isPublic: true },
    orderBy: { updatedAt: "asc" },
  });

  await clearAllChunks();

  let chunkCount = 0;

  for (const item of items) {
    const parts = await splitKnowledgeBody(item.body);
    if (parts.length === 0) continue;

    const embeddings = await embedDocuments(parts);
    const rows = parts.map((content, index) => ({
      id: randomUUID(),
      itemId: item.id,
      content,
      embedding: embeddings[index]!,
      tokenCount: content.length,
    }));

    await insertChunks(rows);
    chunkCount += rows.length;
  }

  return {
    itemCount: items.length,
    chunkCount,
    durationMs: Date.now() - started,
  };
}
