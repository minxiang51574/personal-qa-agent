# 生产发布步骤清单（Vercel + Neon）

面向「不买服务器」的托管部署：用 **Vercel** 跑 Next.js，用 **Neon** 跑带 pgvector 的 PostgreSQL。

按章节从上到下勾选执行即可。每完成一节，再进入下一节。

---

## 架构示意

```
访客 / HR
   ↓ HTTPS
Vercel（Next.js 前台 + API）
   ↓ DATABASE_URL
Neon Postgres（含 pgvector）
   ↓ 外网 HTTPS
智谱等 LLM / Embedding API
```

---

## 0. 发布前准备

- [ ] 本机 Node.js **20+**、pnpm 可用（`nvm use`）
- [ ] 本地已跑通：前台问答、后台登录、重新索引
- [ ] 已准备 **智谱（或兼容）API Key**
- [ ] 已准备管理员强密码（不要用默认 `change-me`）
- [ ] 已准备 `SESSION_SECRET`（建议 ≥ 32 位随机字符串）

生成本地随机串示例：

```bash
openssl rand -base64 48
```

**重要（仓库现状）：**

- 当前工作空间远端多为 **Gitee**（`mx-work-apace`）
- Vercel 默认对接 **GitHub / GitLab / Bitbucket**，一般不直接连 Gitee
- 因此需要先完成「步骤 1」让 Vercel 能拉到代码

本地开发地址（发布前自测用，不是生产地址）：

| 页面 | 地址 |
| --- | --- |
| 前台 | http://localhost:3000 |
| 后台 | http://localhost:3000/admin/login |

---

## 1. 让 Vercel 能拉到代码（三选一）

### 方案 A（推荐）：单独建 GitHub 仓库

适合：只想把本项目挂到托管，不想整仓暴露。

1. 在 GitHub 新建空仓库，例如 `personal-qa-agent`（不要勾选自动加 README，避免首次 push 冲突）
2. 在本机把当前目录推上去（示例命令，按你的 GitHub 用户名/仓名替换）：

```bash
cd /path/to/mx-work-apace/sources/personal-qa-agent

# 若该目录还不是独立 git 仓库，可临时初始化并推送
git init
git add .
git commit -m "chore: initial personal-qa-agent for deploy"
git branch -M main
git remote add origin https://github.com/<你的用户名>/personal-qa-agent.git
git push -u origin main
```

注意：

- **不要**把 `.env` 推上去（项目 `.gitignore` 应已忽略）
- 若该目录已在工作空间 git 中跟踪，更稳妥做法是：用 `git subtree` / 复制干净目录再 init，或在 GitHub 手动上传；核心是：**GitHub 仓根目录应直接是本项目的 `package.json` 所在目录**

- [ ] GitHub 仓库已有最新代码
- [ ] 打开 GitHub 确认看不到 `.env` 密钥

### 方案 B：整个工作空间同步到 GitHub

适合：希望 Vercel 直接连 monorepo。

1. 把 `mx-work-apace` 同步到 GitHub（或新建镜像仓）
2. Vercel 创建项目时，**Root Directory** 填：`sources/personal-qa-agent`

- [ ] GitHub 上已有工作空间仓
- [ ] 已记住 Root Directory 要填子目录

### 方案 C：不绑 Git，用 Vercel CLI 本地部署

适合：暂时不想折腾 GitHub。

```bash
cd sources/personal-qa-agent
npx vercel login
npx vercel          # 预览部署，按提示选项目
npx vercel --prod   # 生产部署
```

环境变量可在 CLI 提示时填写，或之后在 Vercel 网页控制台补全。

- [ ] `vercel login` 成功
- [ ] 至少完成一次 `vercel --prod`

> 后续若改用 Git 自动部署，仍建议回到方案 A/B。

---

## 2. 创建 Neon 数据库

1. 打开 [https://neon.tech](https://neon.tech) 注册并登录
2. 新建 Project（名称随意，如 `personal-qa-agent`）
3. 进入 Dashboard → 复制 **Connection string**（形如 `postgresql://...`）
4. 先存到本地备忘（不要发到公开聊天/公开仓库）

说明：

- Neon 支持 pgvector；首次迁移 SQL 含 `CREATE EXTENSION IF NOT EXISTS vector;`
- 免费档对个人演示一般够用；闲置后可能冷启动，第一次请求会稍慢

- [ ] 已拿到 Neon `DATABASE_URL`
- [ ] 连接串已妥善保存

---

## 3. 对生产库执行迁移 + Seed

在本机进入项目目录，**临时**导出生产环境变量（仅当前终端有效，不要写入会提交的文件）：

```bash
cd sources/personal-qa-agent
nvm use

export DATABASE_URL="粘贴你的 Neon 连接串"
export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD="换成你的强密码"
export SESSION_SECRET="换成很长的随机串"

pnpm install
pnpm db:deploy    # prisma migrate deploy
pnpm db:seed      # 创建管理员 + 示例知识
```

验收：

- [ ] `db:deploy` 无报错
- [ ] `db:seed` 无报错
- [ ] Neon 控制台能看到表（如 `AdminUser`、`KnowledgeItem`、`KnowledgeChunk` 等）
- [ ] 已记住管理员账号密码（登录后台用）

若 seed 提示管理员已存在：可忽略，或到 Neon SQL Editor 清表后重跑（谨慎操作）。

---

## 4. 在 Vercel 创建项目并配置环境变量

1. 打开 [https://vercel.com](https://vercel.com) 登录
2. **Add New Project** → 选择步骤 1 的 GitHub 仓库  
   - 若用方案 C，可跳过「选仓」，直接在已有 Project 里配变量后 Redeploy
3. 项目设置：
   - Framework Preset：`Next.js`
   - Root Directory：
     - 方案 A（独立仓）：保持默认根目录
     - 方案 B（工作空间仓）：填 `sources/personal-qa-agent`
   - Build / Install：一般用默认即可（需能识别 pnpm）
4. **Environment Variables**（勾选 Production，建议 Preview 也一并填）写入：

| 变量 | 示例 / 说明 |
| --- | --- |
| `DATABASE_URL` | Neon 连接串 |
| `LLM_API_KEY` | 你的模型密钥 |
| `LLM_BASE_URL` | `https://open.bigmodel.cn/api/paas/v4` |
| `LLM_MODEL` | `glm-4-flash` |
| `EMBEDDING_MODEL` | `embedding-3` |
| `EMBEDDING_DIMENSIONS` | `1536` |
| `SESSION_SECRET` | 与步骤 3 相同的长随机串 |
| `ADMIN_USERNAME` | `admin`（主要用于 seed；运行期登录看库里的用户） |
| `ADMIN_PASSWORD` | 强密码（同上，勿用默认弱密码） |

可选：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `RAG_TOP_K` | `4` | 检索条数 |
| `RAG_SCORE_THRESHOLD` | `0.3` | 拒答阈值 |

5. 点击 **Deploy**，等待 Build 完成（状态 Ready）

- [ ] Build 成功
- [ ] 记下生产地址：`https://<项目名>.vercel.app`（以 Vercel 页面显示为准）

Cookie 在生产环境要求 HTTPS；Vercel 默认提供 HTTPS，无需额外配置。

---

## 5. 上线验收

用步骤 4 的生产域名操作：

1. 打开前台：`https://<你的域名>/`
2. 打开后台：`https://<你的域名>/admin/login`
3. 用步骤 3 的管理员账号登录
4. 检查/编辑知识库内容（换成真实简历材料）
5. 点击 **重新索引**（会调用 Embedding，消耗配额）
6. 回到前台，点推荐问题或自问 1～2 个，确认能正常回答

验收勾选：

- [ ] 前台可打开
- [ ] 后台可登录
- [ ] 重新索引成功
- [ ] 前台问答命中知识库（不再是「依据不足」类拒答，除非问题确实无关）

---

## 6.（可选）自定义域名

1. Vercel → 项目 → **Domains**
2. 添加你的域名，按提示配置 DNS
3. 生效后用短链写进简历

- [ ] 自定义域名已解析且可访问 HTTPS

---

## 7. 以后更新代码如何重新部署

### 日常只改代码

```bash
git add .
git commit -m "你的说明"
git push
```

Vercel 检测到 push 后会自动 Build 并替换线上版本。

- [ ] Deployments 最新一条为 Ready
- [ ] 浏览器强刷后看到新版本

### 需要额外操作的情况

| 改动类型 | 额外动作 |
| --- | --- |
| 只改页面 / API 逻辑 | 通常只需 push |
| 改了 Vercel 环境变量 | 保存后 **Redeploy** 一次 |
| 新增/修改 Prisma 迁移 | 本机对生产 `DATABASE_URL` 再跑 `pnpm db:deploy`，再部署 |
| 后台改了知识内容 | **不必重新部署**；保存后点 **重新索引** |
| 改了 Embedding 维度/模型 | 部署后务必 **重新索引** |

### 手动再部署一次

Vercel → Deployments → 最新部署旁菜单 → **Redeploy**。

---

## 常见问题

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| Build 找不到 `package.json` | Root Directory 指错 | 改成 `sources/personal-qa-agent` 或改用独立仓 |
| 运行时报数据库错误 | 未 migrate / `DATABASE_URL` 错误 | 复查步骤 3、4 |
| 能打开但全拒答 | 未重新索引 / 无 API Key | 配密钥后后台 reindex |
| 重新索引超时 | 知识条目过多或冷启动 | 条目先控制在演示规模；必要时本地对生产库跑索引 |
| 登录 Cookie 异常 | 非 HTTPS 或 Secret 不一致 | 用 Vercel HTTPS；`SESSION_SECRET` 与线上一致 |
| Neon 第一次很慢 | 免费实例休眠 | 等几秒重试 |

---

## 费用与配额（演示向）

| 服务 | 说明 |
| --- | --- |
| Vercel Hobby | 个人演示通常够用 |
| Neon Free | 小知识库通常够用 |
| 智谱 API | 按调用计费；问答与 reindex 都会消耗 |

---

## 回滚思路（简要）

1. Vercel → Deployments → 找到上一个 Ready 部署 → **Promote to Production**
2. 若误跑了破坏性迁移，需按数据库备份/迁移策略处理（V1 演示建议先少改表结构）

---

## 修订记录

| 日期 | 说明 |
| --- | --- |
| 2026-07-22 | 初版：Vercel + Neon 分步清单；补充 Gitee 与 GitHub/CLI 接入说明 |
