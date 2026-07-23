import { z } from "zod";

export const knowledgeTypeSchema = z.enum([
  "about",
  "project",
  "skill",
  "faq",
  "other",
]);

/** 后台编辑仅暴露标题与正文；类型/公开由系统默认。 */
export const knowledgeUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
});

export type KnowledgeUpdateInput = z.infer<typeof knowledgeUpdateSchema>;
