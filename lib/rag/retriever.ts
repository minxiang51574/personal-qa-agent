import { BaseRetriever, type BaseRetrieverInput } from "@langchain/core/retrievers";
import { Document } from "@langchain/core/documents";
import { appConfig } from "@/lib/config";
import { embedQuery } from "@/lib/rag/embeddings";
import {
  similaritySearch,
  type RetrievedChunk,
} from "@/lib/rag/vector-store";

export type RetrievalResult = {
  chunks: RetrievedChunk[];
  refused: boolean;
  topScore: number;
};

type PgVectorRetrieverInput = BaseRetrieverInput & {
  topK?: number;
  scoreThreshold?: number;
};

/**
 * LangChain Retriever 适配：内部走 pgvector 相似度检索。
 */
export class PgVectorRetriever extends BaseRetriever {
  lc_namespace = ["personal-qa-agent", "retrievers"];

  private topK: number;
  private scoreThreshold: number;

  constructor(fields?: PgVectorRetrieverInput) {
    super(fields);
    this.topK = fields?.topK ?? appConfig.ragTopK;
    this.scoreThreshold = fields?.scoreThreshold ?? appConfig.ragScoreThreshold;
  }

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    const result = await retrieveChunks(query, {
      topK: this.topK,
      scoreThreshold: this.scoreThreshold,
    });

    return result.chunks.map(
      (chunk) =>
        new Document({
          pageContent: chunk.content,
          metadata: {
            id: chunk.id,
            itemId: chunk.itemId,
            title: chunk.title,
            type: chunk.type,
            score: chunk.score,
          },
        }),
    );
  }
}

export async function retrieveChunks(
  query: string,
  options?: {
    topK?: number;
    scoreThreshold?: number;
  },
): Promise<RetrievalResult> {
  const topK = options?.topK ?? appConfig.ragTopK;
  const scoreThreshold = options?.scoreThreshold ?? appConfig.ragScoreThreshold;

  const embedding = await embedQuery(query);
  const chunks = await similaritySearch(embedding, { topK, publicOnly: true });
  const topScore = chunks[0]?.score ?? 0;
  const filtered = chunks.filter((chunk) => chunk.score >= scoreThreshold);

  return {
    chunks: filtered,
    refused: filtered.length === 0,
    topScore,
  };
}
