/**
 * 环境配置读取。
 * 节点 1 仅提供统一入口；节点 2 起再强制校验必填项。
 */

function readString(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const appConfig = {
  databaseUrl: readString("DATABASE_URL"),
  llmApiKey: readString("LLM_API_KEY"),
  llmBaseUrl: readString("LLM_BASE_URL"),
  llmModel: readString("LLM_MODEL", "glm-4-flash"),
  embeddingModel: readString("EMBEDDING_MODEL", "embedding-3"),
  embeddingDimensions: readNumber("EMBEDDING_DIMENSIONS", 1536),
  adminUsername: readString("ADMIN_USERNAME", "admin"),
  adminPassword: readString("ADMIN_PASSWORD"),
  sessionSecret: readString("SESSION_SECRET"),
  ragTopK: readNumber("RAG_TOP_K", 4),
  ragScoreThreshold: readNumber("RAG_SCORE_THRESHOLD", 0.3),
} as const;

export type AppConfig = typeof appConfig;
