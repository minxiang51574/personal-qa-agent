export type KnowledgeType = "about" | "project" | "skill" | "faq" | "other";

export type KnowledgeItem = {
  id: string;
  title: string;
  type: KnowledgeType;
  body: string;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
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

export async function listKnowledge(type?: string) {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const response = await fetch(`/api/admin/knowledge${query}`, {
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

export async function createKnowledge(input: {
  title: string;
  type: KnowledgeType;
  body: string;
  tags: string[];
  isPublic: boolean;
}) {
  const response = await fetch("/api/admin/knowledge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseJson<{ item: KnowledgeItem }>(response);
}

export async function updateKnowledge(
  id: string,
  input: Partial<{
    title: string;
    type: KnowledgeType;
    body: string;
    tags: string[];
    isPublic: boolean;
  }>,
) {
  const response = await fetch(`/api/admin/knowledge/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseJson<{ item: KnowledgeItem }>(response);
}

export async function deleteKnowledge(id: string) {
  const response = await fetch(`/api/admin/knowledge/${id}`, {
    method: "DELETE",
  });
  return parseJson<{ ok: boolean; message?: string }>(response);
}

export async function reindexKnowledge() {
  const response = await fetch("/api/admin/reindex", { method: "POST" });
  return parseJson<{
    ok: boolean;
    itemCount: number;
    chunkCount: number;
    durationMs: number;
  }>(response);
}
