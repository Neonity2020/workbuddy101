---
name: deep-blog
description: >-
  在 WorkBuddy 101（Next.js + Fumadocs MDX）仓库中撰写并验收中文深度技术博客文章，涵盖架构拆解、工具深度解析、方法论体系与工程复盘。当用户要求「写一篇深度博文」「添加一篇博客」「写篇深度解析」或为 content/blogs/ 新增/大幅扩写技术文章时激活。不适用于 content/docs/ 文档维护、简短更新日志或无需成文的纯问答。
---

# 深度技术博客创作与验收（WorkBuddy 101）

## 适用与不适用范围

- **使用**：在 `content/blogs/` 新增中文深度技术博文、系统架构拆解、产品/工具深度解析、工程复盘长文，或为现有博文大幅补充章节与参考阅读。
- **不使用**：维护 `content/docs/` 操作手册与 `meta.json`、改动站点功能代码、编写简短公告或无需落盘的纯技术问答。

## 输入与输出契约

- **输入**：选题或核心角度；可选参考链接、代码仓库路径、目标读者与是否需要配图封面（`cover`）。
- **输出**：单文件 `content/blogs/<kebab-case-slug>.mdx`（本站 `lib/source.ts` 的 `blogSource` 自动扫描该目录，会自动同步到 `/blogs`、`/blogs/[slug]`、`/sitemap.xml`、`/llms.txt`、`/llms-full.txt` 与 `/api/search`，**无需修改路由、索引或配置代码**）。
- **Frontmatter 必需字段**（严格对齐 `lib/source.ts` Zod schema）：
  - `title`：清晰具体、无营销空话的中文标题；
  - `description`：2–3 句讲清核心痛点、方法与读者收益；
  - `date`：`YYYY-MM-DD` 合法日期（默认取当日）；
  - `author`：默认 `Neonity`（编译/访谈整理类按实际署名）；
  - `tags`：非空字符串数组（优先复用站内已有标签，控制 3–5 个）；
  - `cover`（可选）：本地封面推荐 `/covers/<slug>.webp`（`pnpm optimize:covers` 会同步生成 1200×630 `.jpg` 供 `og:image` 使用）。

## 六步标准执行流

1. **盘点存量与标签复用**
   - 执行 `head -n 8 content/blogs/*.mdx` 查看现有选题、标题口径与标签集合，避免撞题；
   - 确认 2–5 篇可自然互链的站内 `/blogs/...` 与 `/docs/...` 真实文件。
2. **事实与来源核实**
   - 涉及外部产品、论文、开源仓库、定价、CLI 参数或基准结论时，先检索一手权威来源（arXiv、GitHub、官方文档/工程博客），记录规范 URL；
   - 写作规则与防幻觉要求见 [references/research-and-citations.md](./references/research-and-citations.md)。
3. **定大纲与叙事推进**
   - 采用递进工程结构：真实痛点开篇 → 一句话总纲（`> **一句话总纲**：...`）→ `## 目录` 有序锚点 → 概念与边界（ASCII 架构图 / 对比表）→ 核心机制拆解（目录树 / 精炼代码骨架 / `<Steps>`）→ 退化模式、避坑与安全边界 → 务实落地路径 → 冷静复盘 → `<Callout title="说明">` → `### 参考阅读`（有外部来源时）→ `### 继续读`；
   - 风格、组件清单与可复制骨架见 [references/style-and-structure.md](./references/style-and-structure.md)。
4. **按 MDX 安全规范撰写正文**
   - 仅使用本站 `components/mdx.tsx` 已注册组件（`Callout`、`Steps`/`Step`、`Files`/`Folder`/`File`、`Tabs`/`Tab`）；
   - 正文（代码块与行内代码外）禁止出现裸 `<`（如 `<8KB` 改写为「小于 8 KB」或用反引号包住）和裸 `{...}`；
   - `## 目录` 中每个 `#anchor` 严格匹配 `github-slugger` 规则（去标点、空格转 `-`、英文小写）。
5. **确定性构建与脚本验收**
   - 写作完成后执行类型检查、生产构建与验收脚本：
     ```bash
     pnpm typecheck && pnpm build && node .agents/skills/deep-blog/scripts/verify-blog.mjs <slug>
     ```
   - 若脚本报错（Frontmatter、重定向 URL、死内链、未注册 JSX、断锚点、残留 `**`、未进 sitemap/llms.txt），必须全部修复后重跑，直至退出码为 `0`。
   - 仅做源码快检（尚未构建时）可追加 `--source-only`，但最终交付前必须跑完带构建产物的全量验收。
6. **收口与提交边界**
   - 运行 `git status -s` 确认仅新增/修改目标博文文件（无无关改动）；
   - **未经用户明确要求，不要擅自执行 `git commit` 或 `git push`**；
   - 用户要求提交推送时，**只暂存目标博文文件**（绝不纳入未跟踪的 `content/.DS_Store`），沿用仓库提交规范：`Add blog: <简洁标题>`，推送后回报提交 SHA 与状态。

## 不可违反的硬约束

- **不编造**：严禁虚构论文数值、基准分数、定价、CLI 开关或未核实 URL；查不到确切数字时改用准确机制描述或标注「待核实/以官网为准」。
- **禁用重定向链接**：严禁将 `vertexaisearch.cloud.google.com` 等搜索代理跳转链接写进正文或参考阅读。
- **去 AI 味**：不用「赋能」「革命性」「下一代」「无缝衔接」「众所周知」等空洞套话，不编造案例或假数据；敢于写明方案的适用边界、成本与失效条件。
- **内链必真实**：每个 `/blogs/...` 与 `/docs/...` 链接必须对应磁盘上真实存在的 `.mdx` 文件或索引页。
- **不越界改码**：写博客只动 `content/blogs/`（以及用户明确要求的封面资源），不要顺手修改 `app/`、`components/` 或 `lib/`。

## 配套资源

- 写作风格、MDX 组件清单与标准骨架：[references/style-and-structure.md](./references/style-and-structure.md)
- 资料核实、归因说明与参考阅读规范：[references/research-and-citations.md](./references/research-and-citations.md)
- 确定性双阶段验收脚本：[scripts/verify-blog.mjs](./scripts/verify-blog.mjs)
