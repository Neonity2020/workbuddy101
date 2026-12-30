import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { BookOpen, Compass, Layers } from 'lucide-react';
import Image from 'next/image';
import { siteConfig } from '@/lib/site';

export function baseOptions(): BaseLayoutProps {
  return {
    githubUrl: siteConfig.github,
    nav: {
      title: (
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <Image
            src="/workbuddy-icon.svg"
            alt="WorkBuddy"
            width={24}
            height={24}
            className="size-6 shrink-0"
            unoptimized
          />
          WorkBuddy 101
        </span>
      ),
    },
    links: [
      {
        type: 'main',
        text: '首页',
        url: '/',
        on: 'nav',
      },
      {
        type: 'main',
        text: '博客',
        url: '/blogs',
        on: 'nav',
      },
      {
        type: 'menu',
        text: '文档',
        on: 'nav',
        items: [
          {
            type: 'main',
            icon: <Compass className="size-4" />,
            text: '快速开始',
            description: '认识我的 WorkBuddy 工作流全景',
            url: '/docs',
          },
          {
            type: 'main',
            icon: <Layers className="size-4" />,
            text: '核心方法',
            description: '上下文、Skills、MCP、自动化与协作',
            url: '/docs/methods/context',
          },
          {
            type: 'main',
            icon: <BookOpen className="size-4" />,
            text: '实战用例',
            description: '可直接复用的真实场景与提示词',
            url: '/docs/use-cases/code-review',
          },
        ],
      },
    ],
  };
}
