# WorkBuddy 101

个人 WorkBuddy 生态实践手册，使用 Fumadocs 17 + Next.js 16 构建，分享我日常使用 WorkBuddy 的方法、工作流与真实用例。

## 内容结构

- `content/docs/index.mdx`：快速开始与工作流全景
- `content/docs/methods/`：上下文工程、Skills、MCP、自动化、多 Agent、记忆管理
- `content/docs/use-cases/`：代码巡检、文档站、定时简报、数据报表、并行调研、快速原型
- `content/docs/templates/`：提示词模板、Skill 骨架、验收清单
- `content/docs/about.mdx`：站点说明与更新记录
- `content/blogs/`：独立博客系统（`/blogs`），含 `date`、`author`、`tags` frontmatter

文档目录结构由各级 `meta.json` 的 `pages` 字段显式控制；博客按 `date` 倒序排列并支持标签筛选，文档与博客共用同一搜索索引。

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
