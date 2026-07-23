"use client";

import { useEffect, useState } from "react";

export type KnowledgeFormValue = {
  title: string;
  body: string;
};

export function KnowledgeForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<KnowledgeFormValue>;
  submitLabel: string;
  onSubmit: (value: KnowledgeFormValue) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initial) return;
    setTitle(initial.title ?? "");
    setBody(initial.body ?? "");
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
            body: body.trim(),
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
        <span className="text-zinc-700">正文</span>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={14}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        {busy ? "保存并索引中…" : submitLabel}
      </button>
    </form>
  );
}
