"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout } from "@/lib/admin-api";

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-sm text-zinc-500">personal-qa-agent / admin</p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {title}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
          >
            前台
          </Link>
          <Link
            href="/admin/knowledge"
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
          >
            知识库
          </Link>
          <button
            type="button"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-700"
            onClick={async () => {
              await logout();
              router.replace("/admin/login");
            }}
          >
            退出
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
