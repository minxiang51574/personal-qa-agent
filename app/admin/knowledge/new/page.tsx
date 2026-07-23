"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";

/** 新建入口已改为上传 Markdown，此页重定向到知识库。 */
export default function NewKnowledgePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/knowledge");
  }, [router]);

  return (
    <AdminShell title="知识库">
      <p className="text-sm text-zinc-500">正在跳转到知识库上传页…</p>
    </AdminShell>
  );
}
