import { prisma } from "@/lib/db";
import { appConfig } from "@/lib/config";
import { toPgVectorLiteral } from "@/lib/rag/embeddings";

export type RetrievedChunk = {
  id: string;
  itemId: string;
  content: string;
  score: number;
  title: string;
  type: string;
};

type SearchRow = {
  id: string;
  itemId: string;
  content: string;
  score: number;
  title: string;
  type: string;
};

export async function clearAllChunks() {
  await prisma.knowledgeChunk.deleteMany();
}

export async function insertChunks(
  rows: Array<{
    id: string;
    itemId: string;
    content: string;
    embedding: number[];
    tokenCount?: number;
  }>,
) {
  for (const row of rows) {
    const vector = toPgVectorLiteral(row.embedding);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "KnowledgeChunk" ("id", "itemId", "content", "embedding", "tokenCount", "createdAt")
       VALUES ($1, $2, $3, $4::vector, $5, NOW())`,
      row.id,
      row.itemId,
      row.content,
      vector,
      row.tokenCount ?? null,
    );
  }
}

export async function similaritySearch(
  queryEmbedding: number[],
  options?: {
    topK?: number;
    publicOnly?: boolean;
  },
): Promise<RetrievedChunk[]> {
  const topK = options?.topK ?? appConfig.ragTopK;
  const publicOnly = options?.publicOnly ?? true;
  const vector = toPgVectorLiteral(queryEmbedding);

  const rows = await prisma.$queryRawUnsafe<SearchRow[]>(
    `SELECT
      c."id" AS id,
      c."itemId" AS "itemId",
      c."content" AS content,
      (1 - (c."embedding" <=> $1::vector))::float8 AS score,
      i."title" AS title,
      i."type"::text AS type
    FROM "KnowledgeChunk" c
    INNER JOIN "KnowledgeItem" i ON i."id" = c."itemId"
    WHERE c."embedding" IS NOT NULL
      ${publicOnly ? 'AND i."isPublic" = true' : ""}
    ORDER BY c."embedding" <=> $1::vector
    LIMIT $2`,
    vector,
    topK,
  );

  return rows.map((row) => ({
    id: row.id,
    itemId: row.itemId,
    content: row.content,
    score: Number(row.score),
    title: row.title,
    type: row.type,
  }));
}
