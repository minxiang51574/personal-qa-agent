"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { KnowledgeForm } from "@/components/admin/KnowledgeForm";
import {
  fetchMe,
  getKnowledge,
  updateKnowledge,
  type KnowledgeItem,
} from "@/lib/admin-api";

export default function EditKnowledgePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<KnowledgeItem | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        const me = await fetchMe();
        if (!me.isLoggedIn) {
          router.replace("/admin/login");
          return;
        }
        const data = await getKnowledge(params.id);
        setItem(data.item);
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [params.id, router]);

  return (
    <AdminShell title="编辑知识条目">
      {loading ? <p className="text-sm text-zinc-500">加载中…</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {item ? (
        <KnowledgeForm
          submitLabel="保存"
          initial={{
            title: item.title,
            type: item.type,
            body: item.body,
            tagsText: item.tags.join(", "),
            isPublic: item.isPublic,
          }}
          onSubmit={async (value) => {
            await updateKnowledge(item.id, value);
            router.replace("/admin/knowledge");
          }}
        />
      ) : null}
    </AdminShell>
  );
}
