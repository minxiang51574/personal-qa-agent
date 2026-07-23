export type KnowledgeItem = {
  id: string;
  title: string;
  type: string;
  body: string;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ReindexResult = {
  ok?: boolean;
  itemCount: number;
  chunkCount: number;
  durationMs: number;
};

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(
      (data as { error?: string }).error || `请求失败（${response.status}）`,
    );
  }
  return data;
}

export async function fetchMe() {
  const response = await fetch("/api/auth/me", { cache: "no-store" });
  return parseJson<{
    isLoggedIn: boolean;
    id?: string;
    username?: string;
  }>(response);
}

export async function login(username: string, password: string) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return parseJson<{ id: string; username: string }>(response);
}

export async function logout() {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  return parseJson<{ ok: boolean }>(response);
}

export async function listKnowledge() {
  const response = await fetch("/api/admin/knowledge", {
    cache: "no-store",
  });
  return parseJson<{ items: KnowledgeItem[] }>(response);
}

export async function getKnowledge(id: string) {
  const response = await fetch(`/api/admin/knowledge/${id}`, {
    cache: "no-store",
  });
  return parseJson<{ item: KnowledgeItem }>(response);
}

export async function updateKnowledge(
  id: string,
  input: { title?: string; body?: string },
) {
  const response = await fetch(`/api/admin/knowledge/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseJson<{ item: KnowledgeItem; reindex: ReindexResult }>(response);
}

export async function deleteKnowledge(id: string) {
  const response = await fetch(`/api/admin/knowledge/${id}`, {
    method: "DELETE",
  });
  return parseJson<{
    ok: boolean;
    message?: string;
    reindex?: ReindexResult;
  }>(response);
}

export async function uploadMarkdown(input: { title: string; file: File }) {
  const form = new FormData();
  form.set("title", input.title);
  form.set("file", input.file);

  const response = await fetch("/api/admin/knowledge/upload", {
    method: "POST",
    body: form,
  });

  return parseJson<{
    ok: boolean;
    strategy: "headings" | "llm" | "whole";
    sourceTitle: string;
    itemCount: number;
    items: KnowledgeItem[];
    reindex: ReindexResult;
  }>(response);
}
