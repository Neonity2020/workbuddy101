import { absoluteUrl, siteConfig } from '@/lib/site';
import type { Metadata } from 'next';

interface PageMetadataOptions {
  title?: string;
  description?: string;
  path: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  tags?: string[];
}

export function createPageMetadata({
  title,
  description = siteConfig.description,
  path,
  type = 'website',
  publishedTime,
  tags,
}: PageMetadataOptions): Metadata {
  const url = absoluteUrl(path);
  return {
    ...(title ? { title } : {}),
    description,
    keywords: [...siteConfig.keywords, ...(tags ?? [])],
    authors: [{ name: siteConfig.author }],
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      title: title ? `${title} · ${siteConfig.name}` : siteConfig.title,
      description,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} · WorkBuddy 生态实践手册`,
        },
      ],
      ...(publishedTime ? { publishedTime } : {}),
      ...(tags ? { tags } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: title ? `${title} · ${siteConfig.name}` : siteConfig.title,
      description,
    },
  };
}

export function createBreadcrumbList(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const docFolderTitles: Record<string, string> = {
  methods: '核心方法',
  'use-cases': '实战用例',
  templates: '模板与清单',
};

export function createDocBreadcrumbs(
  slugs: string[],
  title: string,
): { name: string; path: string }[] {
  const items: { name: string; path: string }[] = [{ name: '文档', path: '/docs' }];
  let current = '';
  slugs.forEach((slug, index) => {
    current += `/${slug}`;
    items.push({
      name: index === slugs.length - 1 ? title : (docFolderTitles[slug] ?? slug),
      path: `/docs${current}`,
    });
  });
  return items;
}
