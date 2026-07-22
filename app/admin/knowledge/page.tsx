"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  deleteKnowledge,
  fetchMe,
  listKnowledge,
  reindexKnowledge,
  type KnowledgeItem,
  type KnowledgeType,
} from "@/lib/admin-api";

const TYPES: Array<KnowledgeType | "all"> = [
  "all",
  "about",
  "project",
  "skill",
  "faq",
  "other",
];

export default function KnowledgeListPage() {
  const router = useRouter();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [type, setType] = useState<KnowledgeType | "all">("all");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [reindexing, setReindexing] = useState(false);

  const load = async (selectedType: KnowledgeType | "all") => {
    setLoading(true);
    setError("");
    try {
      const me = await fetchMe();
      if (!me.isLoggedIn) {
        router.replace("/admin/login");
        return;
      }
      const data = await listKnowledge(
        selectedType === "all" ? undefined : selectedType,
      );
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(type);
  }, [type]);

  return (
    <AdminShell title="知识库管理">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TYPES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setType(item)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                type === item
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-300 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={reindexing}
            onClick={async () => {
              setReindexing(true);
              setMessage("");
              setError("");
              try {
                const result = await reindexKnowledge();
                setMessage(
                  `重新索引成功：${result.itemCount} 条目 / ${result.chunkCount} 分块，耗时 ${result.durationMs}ms`,
                );
              } catch (err) {
                setError(err instanceof Error ? err.message : "重新索引失败");
              } finally {
                setReindexing(false);
              }
            }}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            {reindexing ? "索引中…" : "重新索引"}
          </button>
          <Link
            href="/admin/knowledge/new"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-700"
          >
            新建条目
          </Link>
        </div>
      </div>

      {message ? <p className="mb-3 text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="text-sm text-zinc-500">加载中…</p> : null}

      {!loading && items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
          暂无知识条目。可新建，或执行 `pnpm db:seed` 写入示例数据。
        </p>
      ) : null}

      <div className="space-y-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-medium text-zinc-900">{item.title}</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {item.type} · {item.isPublic ? "公开" : "私有"} · 更新于{" "}
                  {new Date(item.updatedAt).toLocaleString()}
                </p>
                {item.tags.length > 0 ? (
                  <p className="mt-2 text-xs text-zinc-500">
                    标签：{item.tags.join(", ")}
                  </p>
                ) : null}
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
                      setMessage(
                        result.message ||
                          "已删除。请重新索引以使前台检索生效。",
                      );
                      await load(type);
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
