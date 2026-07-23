import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import { splitMarkdownDocument } from "@/lib/rag/md-split";
import { reindexPublicKnowledge } from "@/lib/rag/reindex";

const MAX_BYTES = 1.5 * 1024 * 1024; // 1.5MB

function isMarkdownFilename(name: string) {
  return /\.(md|markdown)$/i.test(name);
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  try {
    const form = await request.formData();
    const titleRaw = form.get("title");
    const file = form.get("file");

    const title =
      typeof titleRaw === "string" ? titleRaw.trim().slice(0, 200) : "";
    if (!title) {
      return jsonError("请填写文档标题", 400);
    }
    if (!(file instanceof File)) {
      return jsonError("请上传 Markdown 文件", 400);
    }
    if (!isMarkdownFilename(file.name)) {
      return jsonError("仅支持 .md / .markdown 文件", 400);
    }
    if (file.size <= 0) {
      return jsonError("文件为空", 400);
    }
    if (file.size > MAX_BYTES) {
      return jsonError("文件过大（上限约 1.5MB）", 400);
    }

    const markdown = (await file.text()).trim();
    if (!markdown) {
      return jsonError("Markdown 内容为空", 400);
    }

    const { sections, strategy } = await splitMarkdownDocument(markdown, title);
    const sourceTag = `doc:${title}`;

    const items = await prisma.$transaction(
      sections.map((section) =>
        prisma.knowledgeItem.create({
          data: {
            title: section.title.slice(0, 200),
            type: "other",
            body: section.body,
            tags: [sourceTag],
            isPublic: true,
          },
        }),
      ),
    );

    const reindex = await reindexPublicKnowledge();

    return jsonOk(
      {
        ok: true,
        strategy,
        sourceTitle: title,
        itemCount: items.length,
        items,
        reindex,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("upload markdown failed", error);
    const message =
      error instanceof Error ? error.message : "上传解析失败";
    return jsonError(message, 500);
  }
}
