import { requireAdmin } from "@/lib/auth";
import { jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const items = await prisma.knowledgeItem.findMany({
    orderBy: { updatedAt: "desc" },
  });

  return jsonOk({ items });
}
