import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import {
  ArrowRight,
  Blocks,
  BookOpenText,
  Bot,
  Code2,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Lightbulb,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { createPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { WechatCta } from '@/components/wechat-cta';
import { absoluteUrl, siteConfig } from '@/lib/site';

export const metadata = createPageMetadata({ path: '/' });

const faqs = [
  {
    q: 'WorkBuddy 101 是什么？',
    a: 'WorkBuddy 101 是一份个人实践手册，记录作者使用 WorkBuddy 生态的方法、工作流与真实用例，包含 6 个核心方法、6 个可复用用例以及提示词、Skill 与验收清单模板。',
  },
  {
    q: '这是 WorkBuddy 官方站点吗？',
    a: '不是。本站是个人实践笔记，与 WorkBuddy 官方无关；使用的 WorkBuddy 徽标归腾讯所有，仅用于标识与本站内容直接相关的生态主题。',
  },
  {
    q: '文档和博客有什么区别？',
    a: '文档（/docs）是可照着做的操作手册，按核心方法、实战用例、模板与清单组织；博客（/blogs）是实践随笔与复盘，记录取舍、踩坑与演化过程。',
  },
  {
    q: '如何开始使用这份手册？',
    a: '建议先读「快速开始」了解四步工作法，再挑一个贴近自己工作的实战用例照着跑通，最后把有效的提示词与约束沉淀到自己的模板库。',
  },
];

const workflow = [
  {
    step: '01',
    icon: <Lightbulb className="size-5" />,
    title: '先定义任务边界',
    desc: '把目标、输入、验收标准写清楚，再决定交给对话、Agent 还是自动化。',
  },
  {
    step: '02',
    icon: <Layers className="size-5" />,
    title: '补足上下文',
    desc: '给足仓库结构、文档与约束，让 AI 从「猜」变成「照着做」。',
  },
  {
    step: '03',
    icon: <Blocks className="size-5" />,
    title: '接上工具与技能',
    desc: '用 MCP 连外部系统，用 Skills 把重复流程固化为可复用能力。',
  },
  {
    step: '04',
    icon: <GitBranch className="size-5" />,
    title: '复核并沉淀',
    desc: '人工把关关键改动，把有效提示词与经验回写进文档和记忆。',
  },
];

const useCases = [
  {
    icon: <Code2 className="size-5" />,
    tag: '研发提效',
    title: '仓库巡检与重构',
    desc: '用 CodeWiki 建立全局地图，再让 Agent 按模块定位问题、提交可验证的改动。',
    href: '/docs/use-cases/code-review',
  },
  {
    icon: <BookOpenText className="size-5" />,
    tag: '文档工程',
    title: '文档站与知识库',
    desc: '从大纲到 MDX 页面自动成稿，统一术语、目录与搜索体验。',
    href: '/docs/use-cases/docs-site',
  },
  {
    icon: <Workflow className="size-5" />,
    tag: '自动化',
    title: '定时简报与例行任务',
    desc: '把每周信息收集、整理、归档交给自动化，醒来就能看到结构化摘要。',
    href: '/docs/use-cases/weekly-brief',
  },
  {
    icon: <FileSpreadsheet className="size-5" />,
    tag: '数据处理',
    title: '表格清洗与报表',
    desc: '读取多份 Excel/CSV，核对口径、生成透视表与一页结论。',
    href: '/docs/use-cases/data-report',
  },
  {
    icon: <Bot className="size-5" />,
    tag: '多 Agent',
    title: '并行调研与交叉验证',
    desc: '拆给多个 Agent 分头搜集，再由主对话汇总、去重、形成判断。',
    href: '/docs/use-cases/multi-agent',
  },
  {
    icon: <Sparkles className="size-5" />,
    tag: '快速原型',
    title: '从想法到可运行原型',
    desc: '用最小规格先跑通界面与交互，再逐步补齐数据与边界情况。',
    href: '/docs/use-cases/prototype',
  },
];

const methods = [
  {
    title: '上下文工程',
    desc: '给 AI 一份不会过期的项目简报',
    href: '/docs/methods/context',
  },
  {
    title: 'Skills 沉淀',
    desc: '把一次性提示词变成稳定能力',
    href: '/docs/methods/skills',
  },
  {
    title: 'MCP 工具连接',
    desc: '让文档、数据与外部服务进入工作流',
    href: '/docs/methods/mcp',
  },
  {
    title: '自动化与定时任务',
    desc: '让重复劳动在后台自己完成',
    href: '/docs/methods/automation',
  },
  {
    title: '多 Agent 协作',
    desc: '分工、并行与汇总的协作范式',
    href: '/docs/methods/agents',
  },
  {
    title: '记忆与知识管理',
    desc: '让每次协作都成为下一次的起点',
    href: '/docs/methods/memory',
  },
];

export default function HomePage() {
  return (
    <HomeLayout {...baseOptions()} nav={{ ...baseOptions().nav, transparentMode: 'top' }}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteConfig.name,
          url: siteConfig.url,
          description: siteConfig.description,
          inLanguage: 'zh-CN',
          author: { '@type': 'Person', name: siteConfig.author },
          potentialAction: {
            '@type': 'SearchAction',
            target: `${absoluteUrl('/api/search')}?query={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        }}
      />
      <main>
        {/* Hero */}
        <section className="hero-glow relative overflow-hidden border-b border-fd-border/70">
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative mx-auto max-w-6xl px-6 pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
            <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-6">
              <div className="text-center lg:order-1 lg:text-left">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/80 px-3 py-1 text-xs font-medium text-fd-muted-foreground backdrop-blur">
                  <Zap className="size-3.5 text-fd-primary" />
                  个人实践笔记 · WorkBuddy 生态
                </div>
                <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-fd-foreground sm:text-6xl sm:leading-[1.12] lg:mx-0 lg:text-5xl xl:text-6xl">
                  把 AI 变成
                  <span className="bg-gradient-to-r from-fd-primary to-fd-ring bg-clip-text text-transparent">
                    可复用的工作能力
                  </span>
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-fd-muted-foreground sm:text-lg lg:mx-0 lg:max-w-xl">
                  这里记录我使用 WorkBuddy 生态的方法与用例：如何组织上下文、沉淀 Skills、连接工具、编排自动化，
                  把每一次灵光一现变成稳定可复制的工作流。
                </p>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href="/docs"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground transition hover:opacity-90"
                  >
                    开始阅读
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/docs/use-cases/code-review"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-fd-border bg-fd-background px-5 text-sm font-medium text-fd-foreground transition hover:bg-fd-accent"
                  >
                    浏览实战用例
                  </Link>
                  <Link
                    href="/blogs"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-fd-border bg-fd-background px-5 text-sm font-medium text-fd-foreground transition hover:bg-fd-accent"
                  >
                    阅读博客
                  </Link>
                </div>
                <div className="mx-auto mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-fd-border/70 pt-8 lg:mx-0">
                  {[
                    ['6', '核心方法'],
                    ['6', '真实用例'],
                    ['100%', '可直接复用'],
                  ].map(([value, label]) => (
                    <div key={label} className="lg:text-left lg:pl-2">
                      <div className="text-2xl font-semibold text-fd-foreground sm:text-3xl">{value}</div>
                      <div className="mt-1 text-xs text-fd-muted-foreground sm:text-sm">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative order-first flex items-center justify-center lg:order-2">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-8 rounded-full bg-fd-primary/15 blur-3xl"
                />
                <Image
                  src="/workbuddy-mascot.webp"
                  alt="WorkBuddy 机器人助手"
                  width={700}
                  height={785}
                  priority
                  className="mascot-float relative z-10 h-auto w-44 max-w-none drop-shadow-2xl sm:w-56 lg:w-full lg:max-w-[400px]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section className="mx-auto max-w-5xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-widest text-fd-primary uppercase">My Workflow</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-fd-foreground sm:text-3xl">
              我的四步工作法
            </h2>
            <p className="mt-3 text-sm leading-7 text-fd-muted-foreground">
              不追求「一句话生成全部」，而是把任务拆成可验证的小环节，让工具和人各做擅长的事。
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-fd-border bg-fd-card/60 p-5 transition hover:border-fd-primary/40 hover:bg-fd-card"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-9 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
                    {item.icon}
                  </span>
                  <span className="font-mono text-xs text-fd-muted-foreground/70">{item.step}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-fd-foreground">{item.title}</h3>
                <p className="mt-2 text-xs leading-6 text-fd-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Use cases */}
        <section className="border-y border-fd-border/70 bg-fd-muted/40 py-20">
          <div className="mx-auto max-w-5xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-widest text-fd-primary uppercase">Use Cases</p>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-fd-foreground sm:text-3xl">
                  真实用例，拿来即用
                </h2>
                <p className="mt-3 text-sm leading-7 text-fd-muted-foreground">
                  每个用例都包含场景、操作步骤、可直接复制的提示词与验收清单。
                </p>
              </div>
              <Link
                href="/docs/use-cases/code-review"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-fd-primary hover:underline"
              >
                查看全部用例
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {useCases.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex flex-col rounded-xl border border-fd-border bg-fd-background p-5 transition hover:border-fd-primary/50 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex size-9 items-center justify-center rounded-lg bg-fd-secondary text-fd-primary">
                      {item.icon}
                    </span>
                    <span className="rounded-full bg-fd-secondary px-2.5 py-0.5 text-[11px] font-medium text-fd-muted-foreground">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-fd-foreground">
                    {item.title}
                    <ArrowRight className="size-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-fd-muted-foreground">{item.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Methods */}
        <section className="mx-auto max-w-5xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-widest text-fd-primary uppercase">Methods</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-fd-foreground sm:text-3xl">
              把经验沉淀为方法
            </h2>
            <p className="mt-3 text-sm leading-7 text-fd-muted-foreground">
              工具会迭代，但组织上下文、拆解任务和复盘验收的思路可以长期复用。
            </p>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {methods.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-lg border border-fd-border bg-fd-background px-4 py-4 transition hover:border-fd-primary/40 hover:bg-fd-card"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-fd-foreground">
                  {item.title}
                  <ArrowRight className="size-3.5 text-fd-muted-foreground opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
                <p className="mt-1.5 text-xs text-fd-muted-foreground">{item.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-y border-fd-border/70 bg-fd-muted/40 py-20">
          <div className="mx-auto max-w-5xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-widest text-fd-primary uppercase">FAQ</p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-fd-foreground sm:text-3xl">
                常见问题
              </h2>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {faqs.map((item) => (
                <div key={item.q} className="rounded-xl border border-fd-border bg-fd-background p-5">
                  <h3 className="text-sm font-semibold text-fd-foreground">{item.q}</h3>
                  <p className="mt-2 text-xs leading-6 text-fd-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 公众号引流 */}
        <section className="mx-auto max-w-5xl px-6 py-16">
          <WechatCta />
        </section>

        {/* CTA + Footer */}
        <section className="border-t border-fd-border/70 bg-fd-muted/40 py-16">
          <div className="mx-auto max-w-5xl px-6">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-fd-foreground">从一个小任务开始</h2>
                <p className="mt-2 text-sm text-fd-muted-foreground">
                  先照着「快速开始」跑通一次，再把它改成你自己的工作流。
                </p>
              </div>
              <Link
                href="/docs"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground transition hover:opacity-90"
              >
                进入文档
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-fd-border/70 pt-6 text-xs text-fd-muted-foreground">
              <span>WorkBuddy 101 · 个人实践笔记，非官方站点 · WorkBuddy 徽标归腾讯所有</span>
              <span>基于 Fumadocs 构建</span>
            </div>
          </div>
        </section>
      </main>
    </HomeLayout>
  );
}
