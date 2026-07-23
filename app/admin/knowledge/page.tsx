"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  deleteKnowledge,
  fetchMe,
  listKnowledge,
  uploadMarkdown,
  type KnowledgeItem,
} from "@/lib/admin-api";

export default function KnowledgeListPage() {
  const router = useRouter();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const me = await fetchMe();
      if (!me.isLoggedIn) {
        router.replace("/admin/login");
        return;
      }
      const data = await listKnowledge();
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AdminShell title="知识库管理">
      <section className="mb-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-medium text-zinc-900">上传 Markdown</h2>
        <p className="mt-1 text-sm text-zinc-500">
          填写标题并选择 .md 文件。系统会按标题拆分（不足时用 LLM
          兜底），然后自动重新索引。
        </p>
        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!file) {
              setError("请选择 Markdown 文件");
              return;
            }
            setUploading(true);
            setMessage("");
            setError("");
            try {
              const result = await uploadMarkdown({
                title: docTitle.trim(),
                file,
              });
              const strategyLabel =
                result.strategy === "headings"
                  ? "Markdown 标题"
                  : result.strategy === "llm"
                    ? "LLM 语义拆分"
                    : "整篇保留";
              setMessage(
                `上传成功：拆出 ${result.itemCount} 条（${strategyLabel}），已自动索引 ${result.reindex.chunkCount} 个分块。`,
              );
              setDocTitle("");
              setFile(null);
              await load();
            } catch (err) {
              setError(err instanceof Error ? err.message : "上传失败");
            } finally {
              setUploading(false);
            }
          }}
        >
          <label className="block min-w-0 flex-1 space-y-1 text-sm">
            <span className="text-zinc-700">文档标题</span>
            <input
              value={docTitle}
              onChange={(event) => setDocTitle(event.target.value)}
              required
              placeholder="例如：个人简历"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </label>
          <label className="block min-w-0 flex-1 space-y-1 text-sm">
            <span className="text-zinc-700">Markdown 文件</span>
            <input
              type="file"
              accept=".md,.markdown,text/markdown"
              required
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
              }}
              className="block w-full text-sm text-zinc-700 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            {uploading ? "解析并索引中…" : "上传并解析"}
          </button>
        </form>
      </section>

      {message ? <p className="mb-3 text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="text-sm text-zinc-500">加载中…</p> : null}

      {!loading && items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
          暂无知识条目。请上传一份 Markdown 文档开始。
        </p>
      ) : null}

      <div className="space-y-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-medium text-zinc-900">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  更新于 {new Date(item.updatedAt).toLocaleString()}
                  {item.tags.length > 0
                    ? ` · 来源 ${item.tags.join(", ")}`
                    : ""}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-zinc-600">
                  {item.body}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/admin/knowledge/${item.id}`}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
                >
                  编辑
                </Link>
                <button
                  type="button"
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                  onClick={async () => {
                    if (!window.confirm(`确认删除「${item.title}」？`)) return;
                    try {
                      const result = await deleteKnowledge(item.id);
                      setMessage(result.message || "已删除并自动重新索引。");
                      await load();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "删除失败");
                    }
                  }}
                >
                  删除
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
