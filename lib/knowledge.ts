import { z } from "zod";

export const knowledgeTypeSchema = z.enum([
  "about",
  "project",
  "skill",
  "faq",
  "other",
]);

export const knowledgeCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: knowledgeTypeSchema,
  body: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)).default([]),
  isPublic: z.boolean().default(true),
});

export const knowledgeUpdateSchema = knowledgeCreateSchema.partial();

export type KnowledgeCreateInput = z.infer<typeof knowledgeCreateSchema>;
export type KnowledgeUpdateInput = z.infer<typeof knowledgeUpdateSchema>;
