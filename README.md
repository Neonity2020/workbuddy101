# WorkBuddy 101

个人 WorkBuddy 生态实践手册，使用 Fumadocs 17 + Next.js 16 构建，分享我日常使用 WorkBuddy 的方法、工作流与真实用例。

## 内容结构

- `content/docs/index.mdx`：快速开始与工作流全景
- `content/docs/methods/`：上下文工程、Skills、MCP、自动化、多 Agent、记忆管理
- `content/docs/use-cases/`：代码巡检、文档站、定时简报、数据报表、并行调研、快速原型
- `content/docs/templates/`：提示词模板、Skill 骨架、验收清单
- `content/docs/about.mdx`：站点说明与更新记录
- `content/blogs/`：独立博客系统（`/blogs`），含 `date`、`author`、`tags` frontmatter

文档目录结构由各级 `meta.json` 的 `pages` 字段显式控制；博客按 `date` 倒序排列并支持标签筛选，文档与博客共用同一搜索索引。博客文章支持可选的 `cover` frontmatter（图片 URL），用于文章页顶部展示、列表卡片缩略图与 OpenGraph 分享图。

## 封面图优化

图床上的原始 PNG 往往很大（例如 4480×2520 可达 8 MB），使用脚本可以自动压缩并转为 WebP 存到本地 `public/covers/`：

```bash
pnpm optimize:covers                                  # 扫描 content/blogs 中所有 cover 并自动改写 frontmatter
pnpm optimize:covers https://.../cover.png            # 只优化指定 URL / 本地文件，不改文章
pnpm optimize:covers --quality 75 --max-width 1440 --force  # 调参重压（可用 --dry-run 预览报告）
```

每张封面会生成两个文件：网页展示用的 `<slug>.webp`（默认宽度 ≤ 1600px、质量 80、保留原比例）和社交分享 `og:image` 专用的 `<slug>.jpg`（1200×630，避免部分平台不支持 WebP）。原图缓存在本地 `.cache/covers/`（已 gitignore），换参数重跑无需重新下载。

## 本地开发

```bash
pnpm install
pnpm dev
```

访问 `http://localhost:3000`。

## 构建与检查

```bash
pnpm typecheck
pnpm build
```

新增页面只需在 `content/docs` 下添加 `.mdx` 文件（含 `title` 与 `description` frontmatter），并在对应目录的 `meta.json` 中登记文件名；内置搜索会自动索引新页面。

## 每日 AI 简报自动化

每日简报的完整流程（调研最近 24 小时重要 AI 新闻、撰写、校验并发布）已固化为仓库技能：[`.agents/skills/daily-brief/SKILL.md`](.agents/skills/daily-brief/SKILL.md)，配套调研规范见 [`references/research-and-sources.md`](.agents/skills/daily-brief/references/research-and-sources.md)，脚本为 [`scripts/daily-brief.mjs`](.agents/skills/daily-brief/scripts/daily-brief.mjs)。

产出文件为 `content/blogs/ai-daily-brief-YYYY-MM-DD.mdx`，日期以 `Asia/Shanghai` 当天为准；若同日文件已存在则默认跳过，不覆盖、不重复发布。

### 手动运行与验证

```bash
# 1. 预检日期、同日文章与最近简报（避免重复选题/链接）
node .agents/skills/daily-brief/scripts/daily-brief.mjs preflight

# 2. 按技能调研并撰写当日文件后，先做源码校验
node .agents/skills/daily-brief/scripts/daily-brief.mjs validate --source-only

# 3. 发布（依次执行源码校验、pnpm build、pnpm typecheck、构建产物校验，全部通过后 commit 并 push main）
node .agents/skills/daily-brief/scripts/daily-brief.mjs publish

# 仅验证完整流程、不提交不推送（建议在临时分支或工作区使用测试日期）
node .agents/skills/daily-brief/scripts/daily-brief.mjs publish --date 2026-12-31 --dry-run
```

`publish` 任一步失败都会非零退出且不会 push 半成品；可在输出中看到失败步骤与原因。补发指定日期可让代理加载该技能并传入 `--date YYYY-MM-DD`。

### Multica 定时任务

- 工作区项目 `workbuddy101` 下的 autopilot **AI 每日简报自动发布** 每天北京时间（`Asia/Shanghai`）`07:00` 触发，cron 为 `0 7 * * *`，执行模式为 `create_issue`，负责 agent 为 `coda`。每次运行创建一个 issue，由 agent 按技能执行并在 issue 评论中报告发布、跳过或失败原因。
- 查看配置与运行历史：
  ```bash
  multica autopilot list --output json
  multica autopilot get <autopilot-id> --output json
  multica autopilot trigger-list <autopilot-id> --output json
  multica autopilot runs <autopilot-id> --output json
  ```
- 调整触发时间（`<trigger-id>` 来自 `trigger-list`）：
  ```bash
  multica autopilot trigger-update <autopilot-id> <trigger-id> \
    --cron "0 7 * * *" --timezone Asia/Shanghai --output json
  ```
- 暂停 / 恢复 / 停用：
  ```bash
  multica autopilot update <autopilot-id> --status paused --output json   # 暂停
  multica autopilot update <autopilot-id> --status active --output json   # 恢复
  multica autopilot delete <autopilot-id>                                 # 停用并删除（需确认）
  ```

## 部署（Netlify）

仓库已包含 `netlify.toml`（构建命令 `rm -rf .next && pnpm build`、发布目录 `.next`、Next.js 官方运行时插件）。

- **Git 自动部署**：在 Netlify 控制台选择 *Import from Git* 导入 `Neonity2020/workbuddy101`，配置自动识别，推送到 `main` 即自动构建发布。
- **CLI 手动部署**：`netlify login` 后执行 `netlify init` 关联站点，之后 `netlify deploy --build` 预览、`netlify deploy --build --prod` 发布正式环境。

## SEO / GEO

- 站点地址优先取 `NEXT_PUBLIC_SITE_URL`，其次取 Netlify 构建环境自动注入的 `URL`（即站点主域名），最后回退到 `https://workbuddy101.org`；更换域名时请同步更新 Netlify 环境变量 `NEXT_PUBLIC_SITE_URL` 并重新部署。
- 已提供 `/sitemap.xml`、`/robots.txt`、`/opengraph-image`（OG 图）、规范链接与 OpenGraph/Twitter 卡片，以及 `WebSite`、`TechArticle`、`BlogPosting`、`BreadcrumbList`、`FAQPage` 等 JSON-LD 结构化数据。
- 面向 AI 检索的 `/llms.txt`（目录与可引用摘要）与 `/llms-full.txt`（全文）会根据 MDX 内容自动生成。

## Markdown 中文加粗兼容

`source.config.ts` 注册了 `lib/remark-cjk-emphasis.ts`，在解析前按 CommonMark flanking 规则规范化 `**...**` 两侧的空格，解决中文标点（如 `称为**「加粗」**`、`**「加粗」**描述`）导致加粗失效或跨段错配的问题；对文档与博客全部生效。

## 公众号引流

`components/wechat-cta.tsx` 提供全站统一的「关注公众号：认知凤凰社」卡片（支持一键复制名称），已嵌入首页、博客列表、文章页末尾与每篇文档页底部；公众号名称统一维护在 `lib/site.ts` 的 `wechat` 字段。
