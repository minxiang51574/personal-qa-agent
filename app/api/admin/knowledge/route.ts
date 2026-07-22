import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import {
  knowledgeCreateSchema,
  knowledgeTypeSchema,
} from "@/lib/knowledge";

export async function GET(request: Request) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type");
  const type = typeParam
    ? knowledgeTypeSchema.safeParse(typeParam)
    : null;

  if (type && !type.success) {
    return jsonError("Invalid type filter", 400);
  }

  const items = await prisma.knowledgeItem.findMany({
    where: type?.success ? { type: type.data } : undefined,
    orderBy: { updatedAt: "desc" },
  });

  return jsonOk({ items });
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  try {
    const body = knowledgeCreateSchema.parse(await request.json());
    const item = await prisma.knowledgeItem.create({
      data: {
        title: body.title,
        type: body.type,
        body: body.body,
        tags: body.tags,
        isPublic: body.isPublic,
      },
    });
    return jsonOk({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues.map((i) => i.message).join("; "), 400);
    }
    console.error("create knowledge failed", error);
    return jsonError("Failed to create knowledge item", 500);
  }
}
