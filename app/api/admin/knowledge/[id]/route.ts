import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import { knowledgeUpdateSchema } from "@/lib/knowledge";
import { reindexPublicKnowledge } from "@/lib/rag/reindex";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await context.params;
  const item = await prisma.knowledgeItem.findUnique({ where: { id } });
  if (!item) return jsonError("Knowledge item not found", 404);
  return jsonOk({ item });
}

export async function PUT(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await context.params;

  try {
    const body = knowledgeUpdateSchema.parse(await request.json());
    if (Object.keys(body).length === 0) {
      return jsonError("No fields to update", 400);
    }

    const existing = await prisma.knowledgeItem.findUnique({ where: { id } });
    if (!existing) return jsonError("Knowledge item not found", 404);

    const item = await prisma.knowledgeItem.update({
      where: { id },
      data: body,
    });

    const reindex = await reindexPublicKnowledge();
    return jsonOk({ item, reindex });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues.map((i) => i.message).join("; "), 400);
    }
    console.error("update knowledge failed", error);
    return jsonError("Failed to update knowledge item", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await context.params;
  const existing = await prisma.knowledgeItem.findUnique({ where: { id } });
  if (!existing) return jsonError("Knowledge item not found", 404);

  await prisma.knowledgeItem.delete({ where: { id } });
  const reindex = await reindexPublicKnowledge();
  return jsonOk({
    ok: true,
    message: "已删除，并已自动重新索引。",
    reindex,
  });
}
