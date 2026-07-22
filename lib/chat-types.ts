export type ChatRole = "user" | "assistant";

export type Citation = {
  id: string;
  itemId: string;
  title: string;
  type: string;
  score: number;
  snippet: string;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  citations?: Citation[];
  refused?: boolean;
  error?: string;
  pending?: boolean;
};

export type ChatApiMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};
