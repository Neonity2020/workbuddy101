---
name: daily-brief
description: >-
  在 WorkBuddy 101（Next.js + Fumadocs MDX）仓库完成「AI 每日简报」全流程：调研最近 24 小时重要 AI 新闻、撰写当日 content/blogs/ai-daily-brief-YYYY-MM-DD.mdx、校验并 push 到 main 触发 Netlify 部署。当需要每日定时生成 AI 简报、运行或排查每日简报自动化、补发指定日期简报，或校验/修复某日 AI 每日简报时激活。不适用于深度技术博文（用 deep-blog）或仅修改站点代码。
---

# 每日 AI 简报：调研 → 撰写 → 校验 → 发布

## 适用与不适用范围

- **使用**：生成或补发 `content/blogs/ai-daily-brief-YYYY-MM-DD.mdx`，执行每日简报自动化，或校验/修复某日简报。
- **不使用**：撰写长篇技术博文（使用 `deep-blog` 技能）；修改站点路由、组件、索引或非简报内容。

## 输入输出契约

- **日期输入**：目标日期以 `Asia/Shanghai` 当天为准；脚本默认自动取上海时区当天。仅在补发、排障或 dry-run 测试时传 `--date YYYY-MM-DD`。
- **输出文件**：`content/blogs/ai-daily-brief-YYYY-MM-DD.mdx`（唯一允许新增的文件）。`blogSource` 会自动收录到 `/blogs`、`/blogs/[slug]`、sitemap、`llms.txt` 与搜索索引，**不要改动路由、`meta.json` 或索引代码**。
- **防覆盖**：若目标文件已存在，**默认跳过**，不修改、不重复发布、不 commit、不 push。只有用户明确要求修订已有同日文章时才可人工处理，且仍需完整走校验流程。
- **Frontmatter 字段**（与现有简报严格一致）：
  - `title`：`AI 每日简报｜YYYY-MM-DD：<具体主线>`；
  - `description`：1–3 句摘要；
  - `date`：`YYYY-MM-DD`，等于目标日期；
  - `author`：`Neonity`；
  - `tags`：非空数组，必须包含 `AI` 与 `每日简报`（沿用 `[AI, 每日简报, 行业观察]`）。
- **内容结构**：`> 消息窗口：...（北京时间）` → `## 今日速览`（3 条左右要点）→ `## 1.` 至 `## N.`（6–10 条，建议 8 条；每条含 `**日期：**`、事实、`**为什么值得关注：**`、`**来源：**` 链接）→ `## 当日趋势小结`（2–3 个 `###` 小节 + `**一句话总结：**`）→ 文末 `编辑说明`。
- **覆盖窗口**：目标日期前一日至当日清晨（北京时间，约最近 24 小时）；每条日期只能是前一天或当天。

## 强制流程

### 0. 同步仓库

优先使用当前仓库工作区；如在全新环境（含 Multica autopilot）：

```bash
git clone https://github.com/Neonity2020/workbuddy101.git
cd workbuddy101
```

或使用 `multica repo checkout https://github.com/Neonity2020/workbuddy101`。随后确保位于干净的 `main`：

```bash
git checkout main
git status --short        # 必须无输出或只有接下来要新增的当日简报
git pull --ff-only
```

### 1. 预检：日期、同日文章、最近选题

```bash
node .agents/skills/daily-brief/scripts/daily-brief.mjs preflight
```

- 输出 `SKIP`（目标文件已存在）：**立即停止**，不要重写或覆盖；在运行结果中记录「已存在同日简报，跳过」与文件路径，不 commit、不 push。
- 输出 `NEW`：记下日期、目标路径和最近 5 篇简报的标题与来源链接，用于查重。

### 2. 调研与核实

先阅读 [references/research-and-sources.md](./references/research-and-sources.md)。要点：

- 只收录窗口内的重要 AI 消息，目标 6–10 条（默认 8 条左右）；
- 优先一手来源（官方博客/公告、GitHub、论文、监管文件），主流媒体交叉验证；
- 标注日期与规范直链，禁止搜索重定向链接，禁止编造数字、引语、链接；
- 对照最近简报避免重复选题；不得复用最近 3 篇简报已有的任何来源链接；
- 可靠新闻不足 6 条或来源无法核实时，转第 5 节中止，不硬凑。

### 3. 撰写

按 [references/research-and-sources.md](./references/research-and-sources.md) 的模板与写作细则创建 `content/blogs/ai-daily-brief-YYYY-MM-DD.mdx`。只新增该文件，不改历史博文、站点代码或其他文件。

### 4. 源码校验

```bash
node .agents/skills/daily-brief/scripts/daily-brief.mjs validate --source-only
```

逐项修复直到退出码为 0。校验覆盖：frontmatter、标题与日期、消息窗口、今日速览、6–10 条编号条目、日期行、关注理由、来源链接、重定向链接、正文内重复链接、与最近 3 篇简报的重复链接、趋势小结、编辑说明、MDX 风险与站内链接。

### 5. 校验、提交并发布

统一通过脚本发布（不要手工跳过检查直接 push）：

```bash
node .agents/skills/daily-brief/scripts/daily-brief.mjs publish
```

脚本执行顺序：

1. 确认在 `main` 分支、目标文件为新增未跟踪文件、工作区没有其他改动、当日简报尚未存在于 HEAD、本地 `main` 与 `origin/main` 一致；
2. 源码校验；
3. 若缺依赖执行 `pnpm install --frozen-lockfile`；
4. `pnpm build`（同时生成 Next.js 类型，保证全新克隆也能通过类型检查）；
5. `pnpm typecheck`；
6. 构建产物校验（HTML `<article>`、无残留 `**`、sitemap 与 `llms.txt` 收录）；
7. 全部通过后才 `git add` **仅当日简报**、`git commit -m "docs(blog): 发布 YYYY-MM-DD AI 每日简报"`、`git push origin main`，由 Netlify 自动部署。

任一步失败，脚本非零退出，**不会 commit，也不会 push**。若 `git push` 失败，本地可能留有提交但远端 `main` 未更新，必须在失败原因中说明。

**dry-run / 临时分支验证**（不污染 `main`、不发布测试文章）：

```bash
# 在临时分支或工作区使用测试日期，例如 2026-12-31
node .agents/skills/daily-brief/scripts/daily-brief.mjs publish --date 2026-12-31 --dry-run
```

`--dry-run` 会执行完整源码校验、`pnpm typecheck`、`pnpm build` 与构建产物校验，但跳过 `git add/commit/push`。验证后删除临时文件/分支；不要把测试文章合入 `main`。

### 6. 结果记录

在最终回复 / issue 评论中简洁报告：

- 成功：`PUBLISHED`、日期、文件路径、commit SHA、`pnpm typecheck` 与 `pnpm build` 通过、已 push 到 `main`（Netlify 将自动部署）；
- 跳过：`SKIP`、已存在的文件路径、未做修改与未推送；
- 失败：失败步骤、具体原因、是否有本地 commit、远端 `main` 是否保持不变。

## 异常与兜底

- **无足够可靠新闻**（少于 6 条）、**来源不可核实**、**重复链接无法替换**：不写半成品、不发布，记录原因。
- **校验 / typecheck / build 失败**：修复后重试；无法修复则中止，**禁止 push**。
- **同日简报已存在**：默认跳过，不覆盖。
- **`main` 落后或有无关改动**：先清理并 `git pull --ff-only`，再重新生成；不要强行 push 或 `--force`。
- **`git push` 失败**：记录本地 commit SHA 与失败原因，不要重复生成或制造重复文章。

## 自动化运行说明（Multica Autopilot）

- 仓库默认自动化：项目 `workbuddy101` 下的 Multica autopilot **AI 每日简报自动发布**，每天 `07:00`（`Asia/Shanghai`）按 cron `0 7 * * *` 触发；执行模式 `create_issue`，负责 agent 为 `coda`。每次运行创建一个 issue，agent 在其中按本技能执行并评论结果。
- 运行提示词要求：严格引用 `.agents/skills/daily-brief/SKILL.md`；当天日期按 `Asia/Shanghai`；同日简报已存在则跳过且不重复发布；校验失败或来源不足时不推送半成品，并把原因写在运行 issue 中。
- 常用管理命令（需要 autopilot 写权限）：
  ```bash
  multica autopilot list --output json
  multica autopilot get <autopilot-id> --output json
  multica autopilot runs <autopilot-id> --output json
  multica autopilot trigger-list <autopilot-id> --output json
  # 调整时间：<trigger-id> 来自 trigger-list
  multica autopilot trigger-update <autopilot-id> <trigger-id> --cron "0 7 * * *" --timezone Asia/Shanghai --output json
  # 暂停 / 恢复
  multica autopilot update <autopilot-id> --status paused --output json
  multica autopilot update <autopilot-id> --status active --output json
  ```
- 手动补发或排障时，可直接让代理加载本技能并给出目标日期（`--date YYYY-MM-DD`）。

## 配套资源

- 调研、核实、查重、文章模板与中止条件：[references/research-and-sources.md](./references/research-and-sources.md)
- 预检 / 校验 / 发布脚本：[scripts/daily-brief.mjs](./scripts/daily-brief.mjs)
