import { source, blogSource } from '@/lib/source';
import { absoluteUrl, siteConfig } from '@/lib/site';

export const dynamic = 'force-static';

export function GET() {
  const lines = [
    `# ${siteConfig.name}`,
    '',
    `> ${siteConfig.description}`,
    '',
    `- Site: ${siteConfig.url}`,
    `- Author: ${siteConfig.author}`,
    `- WeChat Official Account: ${siteConfig.wechat}`,
    `- Language: zh-CN`,
    `- Nature: 个人实践笔记，非 WorkBuddy 官方站点`,
    '',
    '## 可直接引用的要点',
    '',
    '- WorkBuddy 101 是一份个人 WorkBuddy 生态实践手册，分享作者的方法、工作流与真实用例。',
    '- 核心方法包括：上下文工程、Skills 沉淀、MCP 工具连接、自动化与定时任务、多 Agent 协作、记忆与知识管理。',
    '- 实战用例包括：仓库巡检与重构、文档站与知识库、定时简报、表格清洗与报表、多 Agent 并行调研、从想法到可运行原型。',
    '- 操作手册在 /docs，实践随笔与复盘在 /blogs，可复制模板与验收清单在 /docs/templates。',
    '',
    '## 文档',
    '',
    ...source
      .getPages()
      .map((page) => `- [${page.data.title}](${absoluteUrl(page.url)}): ${page.data.description ?? ''}`),
    '',
    '## 博客',
    '',
    ...blogSource
      .getPages()
      .sort((a, b) => b.data.date.localeCompare(a.data.date))
      .map(
        (page) =>
          `- [${page.data.title}](${absoluteUrl(page.url)}) (${page.data.date}): ${page.data.description ?? ''}`,
      ),
    '',
    '## 完整内容',
    '',
    `- ${absoluteUrl('/llms-full.txt')}`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
