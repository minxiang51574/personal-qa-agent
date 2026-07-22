import { appConfig } from "@/lib/config";

function requireEmbeddingConfig() {
  if (!appConfig.llmApiKey) {
    throw new Error("LLM_API_KEY is required for embeddings");
  }
  if (!appConfig.llmBaseUrl) {
    throw new Error("LLM_BASE_URL is required for embeddings");
  }
}

async function createEmbeddings(input: string | string[]): Promise<number[][]> {
  requireEmbeddingConfig();

  const response = await fetch(`${appConfig.llmBaseUrl}/embeddings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${appConfig.llmApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: appConfig.embeddingModel,
      input,
      dimensions: appConfig.embeddingDimensions,
    }),
  });

  const json = (await response.json()) as {
    data?: Array<{ embedding: number[]; index: number }>;
    error?: { message?: string };
  };

  if (!response.ok || !json.data) {
    throw new Error(
      json.error?.message || `Embedding request failed (${response.status})`,
    );
  }

  return [...json.data]
    .sort((a, b) => a.index - b.index)
    .map((item) => item.embedding);
}

export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await createEmbeddings(text);
  if (!embedding) {
    throw new Error("Empty embedding result");
  }
  if (embedding.length !== appConfig.embeddingDimensions) {
    throw new Error(
      `Embedding dimensions mismatch: expected ${appConfig.embeddingDimensions}, got ${embedding.length}`,
    );
  }
  return embedding;
}

export async function embedDocuments(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  // 智谱单次建议控制条数；这里按小批量调用更稳
  const batchSize = 8;
  const all: number[][] = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const embeddings = await createEmbeddings(batch);
    for (const embedding of embeddings) {
      if (embedding.length !== appConfig.embeddingDimensions) {
        throw new Error(
          `Embedding dimensions mismatch: expected ${appConfig.embeddingDimensions}, got ${embedding.length}`,
        );
      }
    }
    all.push(...embeddings);
  }
  return all;
}

export function toPgVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}
