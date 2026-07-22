"use client";

import { useEffect, useState } from "react";
import type { KnowledgeType } from "@/lib/admin-api";

const TYPES: KnowledgeType[] = ["about", "project", "skill", "faq", "other"];

export type KnowledgeFormValue = {
  title: string;
  type: KnowledgeType;
  body: string;
  tagsText: string;
  isPublic: boolean;
};

export function KnowledgeForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<KnowledgeFormValue>;
  submitLabel: string;
  onSubmit: (value: {
    title: string;
    type: KnowledgeType;
    body: string;
    tags: string[];
    isPublic: boolean;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [type, setType] = useState<KnowledgeType>(initial?.type ?? "about");
  const [body, setBody] = useState(initial?.body ?? "");
  const [tagsText, setTagsText] = useState(initial?.tagsText ?? "");
  const [isPublic, setIsPublic] = useState(initial?.isPublic ?? true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initial) return;
    setTitle(initial.title ?? "");
    setType(initial.type ?? "about");
    setBody(initial.body ?? "");
    setTagsText(initial.tagsText ?? "");
    setIsPublic(initial.isPublic ?? true);
  }, [initial]);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSubmit({
            title: title.trim(),
            type,
            body: body.trim(),
            tags: tagsText
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
            isPublic,
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : "保存失败");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="block space-y-1 text-sm">
        <span className="text-zinc-700">标题</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-zinc-700">类型</span>
        <select
          value={type}
          onChange={(event) => setType(event.target.value as KnowledgeType)}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400"
        >
          {TYPES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-zinc-700">正文</span>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={12}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-zinc-700">标签（逗号分隔）</span>
        <input
          value={tagsText}
          onChange={(event) => setTagsText(event.target.value)}
          placeholder="frontend, fullstack"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </label>

      <label className="flex items-center gap-2 text-sm text-zinc-700">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(event) => setIsPublic(event.target.checked)}
        />
        公开（参与前台检索）
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        {busy ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}
