import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { reindexPublicKnowledge } from "@/lib/rag/reindex";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST() {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  try {
    const result = await reindexPublicKnowledge();
    return jsonOk({
      ok: true,
      ...result,
    });
  } catch (error) {
    console.error("reindex failed", error);
    const message =
      error instanceof Error ? error.message : "Failed to reindex knowledge";
    return jsonError(message, 500);
  }
}
