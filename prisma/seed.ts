import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type KnowledgeType } from "../generated/prisma/client";

const sampleItems: Array<{
  title: string;
  type: KnowledgeType;
  body: string;
  tags: string[];
  isPublic: boolean;
}> = [
  {
    title: "关于我",
    type: "about",
    body: "我是一名前端工程师，正在系统补齐全栈与 AI 应用工程能力。日常关注 React/Next.js、Node.js、以及基于大模型的 RAG / Agent 产品落地。希望用可演示的作品证明自己能独立完成前后端与检索增强问答闭环。",
    tags: ["intro", "career"],
    isPublic: true,
  },
  {
    title: "为什么转全栈",
    type: "about",
    body: "从前端出发后，我发现很多问题卡在接口设计、数据建模和部署联调。转向全栈是为了把需求从页面一直推进到可上线的服务，而不是只停留在 UI 层。个人问答 Agent 就是一次完整练手：鉴权、CRUD、向量检索、流式输出、管理后台一体化。",
    tags: ["motivation"],
    isPublic: true,
  },
  {
    title: "主要技术栈",
    type: "skill",
    body: "前端：TypeScript、React、Next.js、Tailwind CSS。后端与数据：Node.js、Prisma、PostgreSQL。AI 工程：LangChain.js、Embedding、pgvector 相似度检索、SSE 流式问答。工程习惯：先写需求与技术设计，再按可验收节点推进。",
    tags: ["typescript", "nextjs", "postgres", "langchain"],
    isPublic: true,
  },
  {
    title: "personal-qa-agent 项目",
    type: "project",
    body: "personal-qa-agent 是面向招聘方的个人数字分身。访客可在前台聊天了解我的经历；我在后台维护知识库并一键重新索引。技术上采用 Next.js + LangChain.js + PostgreSQL/pgvector，支持引用来源展示与未知拒答，避免模型编造经历。",
    tags: ["project", "rag", "agent"],
    isPublic: true,
  },
  {
    title: "项目中我负责什么",
    type: "project",
    body: "在本项目中我独立完成：需求与技术方案、Next.js 全栈实现、鉴权与知识库 CRUD、LangChain 分块/Embedding/检索、流式问答 API、访客对话 UI、管理后台，以及本地 Docker/pgvector 启动说明。",
    tags: ["ownership"],
    isPublic: true,
  },
  {
    title: "擅长解决的问题",
    type: "skill",
    body: "我擅长把模糊需求拆成可交付节点；能把前端体验与后端接口、数据模型放在同一条闭环里推进。对 RAG 场景会重点处理：资料结构化、检索阈值、拒答策略、引用可追溯，而不是只做一个聊天框。",
    tags: ["problem-solving"],
    isPublic: true,
  },
  {
    title: "最近在学什么",
    type: "faq",
    body: "最近重点学习 Agent 工程化：工具调用边界、检索质量评估、流式交互、以及把个人知识库做成可持续维护的内容系统。也会补齐 Postgres 与向量检索在真实部署中的注意事项。",
    tags: ["learning"],
    isPublic: true,
  },
  {
    title: "如何联系我",
    type: "faq",
    body: "演示环境默认不公开私人联系方式。正式投递时请通过简历中的邮箱/电话联系；如需开放联系方式，可在管理后台新增一条公开 FAQ 并重新索引。",
    tags: ["contact"],
    isPublic: true,
  },
  {
    title: "内部备注（不公开）",
    type: "other",
    body: "这是私有条目示例，不应出现在前台检索结果中。可用于存放草稿、敏感说明或未公开内容。",
    tags: ["private"],
    isPublic: false,
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for seed");
  }

  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin123";

  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await prisma.adminUser.upsert({
      where: { username },
      update: { passwordHash },
      create: { username, passwordHash },
    });
    console.log(`Seeded admin user: ${admin.username} (${admin.id})`);

    for (const item of sampleItems) {
      const existing = await prisma.knowledgeItem.findFirst({
        where: { title: item.title },
      });
      if (existing) {
        await prisma.knowledgeItem.update({
          where: { id: existing.id },
          data: item,
        });
      } else {
        await prisma.knowledgeItem.create({ data: item });
      }
    }

    console.log(`Seeded ${sampleItems.length} knowledge items (upsert by title)`);
    console.log("Reminder: run reindex from /admin/knowledge after configuring LLM_API_KEY");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
