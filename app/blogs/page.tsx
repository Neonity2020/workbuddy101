import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import { getBlogPosts } from '@/lib/blog';
import { BlogFilter } from '@/components/blog-filter';
import { WechatCta } from '@/components/wechat-cta';
import { PenLine } from 'lucide-react';
import { createPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { absoluteUrl } from '@/lib/site';

export const metadata = createPageMetadata({
  title: '博客',
  description: '关于 WorkBuddy 生态的实践随笔、复盘与效率思考。',
  path: '/blogs',
});

export default async function BlogsPage() {
  const posts = await getBlogPosts();
  const tagCount = new Set(posts.flatMap((post) => post.tags)).size;

  return (
    <HomeLayout {...baseOptions()} nav={{ ...baseOptions().nav, transparentMode: 'top' }}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: '博客与复盘 · WorkBuddy 101',
          description: '关于 WorkBuddy 生态的实践随笔、复盘与效率思考。',
          url: absoluteUrl('/blogs'),
          inLanguage: 'zh-CN',
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: posts.map((post, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: absoluteUrl(post.url),
              name: post.title,
            })),
          },
        }}
      />
      <main>
        <section className="hero-glow relative overflow-hidden border-b border-fd-border/70">
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative mx-auto max-w-5xl px-6 py-16 text-center sm:py-20">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/80 px-3 py-1 text-xs font-medium text-fd-muted-foreground backdrop-blur">
              <PenLine className="size-3.5 text-fd-primary" />
              Blog · 实践随笔
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-fd-foreground sm:text-5xl">
              博客与复盘
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-fd-muted-foreground sm:text-base">
              文档区放可照着做的操作手册，这里放我在使用 WorkBuddy 过程中的思考、取舍与复盘。
            </p>
            <div className="mx-auto mt-9 flex items-center justify-center gap-8 border-t border-fd-border/70 pt-6 text-xs text-fd-muted-foreground sm:text-sm">
              <span>
                <strong className="text-fd-foreground">{posts.length}</strong> 篇文章
              </span>
              <span>
                <strong className="text-fd-foreground">{tagCount}</strong> 个主题标签
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-14">
          <BlogFilter posts={posts} />
          <div className="mt-12">
            <WechatCta />
          </div>
        </section>
      </main>
    </HomeLayout>
  );
}
