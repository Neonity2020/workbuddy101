import { blogSource } from '@/lib/source';
import { getMDXComponents } from '@/components/mdx';
import { BlogTOC } from '@/components/blog-toc';
import { WechatCta } from '@/components/wechat-cta';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import { DocsBody, DocsDescription, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { ArrowLeft, CalendarDays, Clock3 } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createBreadcrumbList, createPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { absoluteUrl, siteConfig } from '@/lib/site';

export default async function BlogArticlePage(props: PageProps<'/blogs/[slug]'>) {
  const { slug } = await props.params;
  const page = blogSource.getPage([slug]);
  if (!page) notFound();

  const { body: MDX, toc } = await page.data.load();
  const structuredData = await page.data.structuredData();
  const contentLength = structuredData.contents
    .map((item) => item.content)
    .join('')
    .length;
  const readingMinutes = Math.max(1, Math.round(contentLength / 350));

  return (
    <HomeLayout {...baseOptions()}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: page.data.title,
          description: page.data.description,
          url: absoluteUrl(page.url),
          mainEntityOfPage: absoluteUrl(page.url),
          datePublished: page.data.date,
          dateModified: page.data.date,
          inLanguage: 'zh-CN',
          keywords: page.data.tags.join(', '),
          author: { '@type': 'Person', name: page.data.author },
          publisher: { '@type': 'Person', name: siteConfig.author },
          isPartOf: { '@type': 'WebSite', name: siteConfig.name, url: siteConfig.url },
          breadcrumb: createBreadcrumbList([
            { name: '博客', path: '/blogs' },
            { name: page.data.title ?? '', path: page.url },
          ]),
        }}
      />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <div className="flex gap-12">
          <article className="min-w-0 flex-1">
            <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-fd-muted-foreground">
              <Link
                href="/blogs"
                className="inline-flex items-center gap-1 font-medium text-fd-primary hover:underline"
              >
                <ArrowLeft className="size-3.5" />
                返回博客
              </Link>
              <span>·</span>
              <time dateTime={page.data.date} className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" />
                {page.data.date}
              </time>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3.5" />
                约 {readingMinutes} 分钟
              </span>
              <span>·</span>
              <span>{page.data.author}</span>
            </div>

            {page.data.tags.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {page.data.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-fd-secondary px-2.5 py-0.5 text-[11px] font-medium text-fd-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <DocsTitle>{page.data.title}</DocsTitle>
            <DocsDescription>{page.data.description}</DocsDescription>
            {page.data.cover && (
              <div className="mb-8 overflow-hidden rounded-xl border border-fd-border bg-fd-muted/30">
                <img
                  src={page.data.cover}
                  alt={page.data.title ?? '博客封面图'}
                  className="block w-full object-cover"
                />
              </div>
            )}
            <DocsBody>
              <MDX
                components={getMDXComponents({
                  a: createRelativeLink(blogSource, page),
                })}
              />
            </DocsBody>

            <div className="mt-12 space-y-6 border-t border-fd-border pt-6">
              <WechatCta compact />
              <Link
                href="/blogs"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-fd-primary hover:underline"
              >
                <ArrowLeft className="size-4" />
                查看全部文章
              </Link>
            </div>
          </article>

          {toc.length > 0 && (
            <aside className="hidden w-56 shrink-0 lg:block">
              <BlogTOC toc={toc} />
            </aside>
          )}
        </div>
      </main>
    </HomeLayout>
  );
}

export function generateStaticParams() {
  return blogSource.generateParams().map(({ slug }) => ({ slug: slug.join('/') }));
}

export async function generateMetadata(props: PageProps<'/blogs/[slug]'>) {
  const { slug } = await props.params;
  const page = blogSource.getPage([slug]);
  if (!page) notFound();

  // 本地优化封面会同时生成 1200×630 JPEG 供 og:image 使用，避免部分社交平台不支持 WebP
  const ogCover =
    page.data.cover?.startsWith('/covers/') && page.data.cover.endsWith('.webp')
      ? page.data.cover.replace(/\.webp$/, '.jpg')
      : page.data.cover;

  return createPageMetadata({
    title: page.data.title,
    description: page.data.description,
    path: page.url,
    type: 'article',
    publishedTime: page.data.date,
    tags: page.data.tags,
    image: ogCover,
  });
}
