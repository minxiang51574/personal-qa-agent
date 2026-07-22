"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { KnowledgeForm } from "@/components/admin/KnowledgeForm";
import { createKnowledge, fetchMe } from "@/lib/admin-api";

export default function NewKnowledgePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const run = async () => {
      const me = await fetchMe();
      if (!me.isLoggedIn) {
        router.replace("/admin/login");
        return;
      }
      setReady(true);
    };
    void run();
  }, [router]);

  if (!ready) {
    return (
      <AdminShell title="新建知识条目">
        <p className="text-sm text-zinc-500">校验登录状态…</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="新建知识条目">
      <KnowledgeForm
        submitLabel="创建"
        onSubmit={async (value) => {
          await createKnowledge(value);
          router.replace("/admin/knowledge");
        }}
      />
    </AdminShell>
  );
}
