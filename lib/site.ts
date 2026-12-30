export const siteConfig = {
  name: 'WorkBuddy 101',
  title: 'WorkBuddy 101 · 我的 WorkBuddy 生态实践手册',
  description:
    '记录我使用 WorkBuddy 生态的方法、工作流与真实用例：从上下文管理、Skills 沉淀、MCP 工具连接到自动化与多 Agent 协作。',
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    'https://neonity2020.github.io/workbuddy101'
  ).replace(/\/$/, ''),
  author: 'Neonity',
  wechat: '认知凤凰社',
  github: 'https://github.com/Neonity2020/workbuddy101',
  locale: 'zh_CN',
  keywords: [
    'WorkBuddy',
    'WorkBuddy 教程',
    'WorkBuddy 用例',
    'WorkBuddy 工作流',
    'AI 工作流',
    'Skills',
    'MCP',
    '自动化',
    '多 Agent',
  ],
} as const;

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`;
}
