'use client';

import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { BlogPostSummary } from '@/lib/blog';

export function BlogFilter({ posts }: { posts: BlogPostSummary[] }) {
  const tags = Array.from(new Set(posts.flatMap((post) => post.tags))).sort();
  const [activeTag, setActiveTag] = useState<string>('全部');
  const visible = activeTag === '全部' ? posts : posts.filter((post) => post.tags.includes(activeTag));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {['全部', ...tags].map((tag) => {
          const active = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={
                active
                  ? 'rounded-full bg-fd-primary px-3.5 py-1.5 text-xs font-medium text-fd-primary-foreground transition'
                  : 'rounded-full border border-fd-border bg-fd-background px-3.5 py-1.5 text-xs font-medium text-fd-muted-foreground transition hover:border-fd-primary/40 hover:text-fd-foreground'
              }
            >
              {tag}
            </button>
          );
        })}
        <span className="ml-auto text-xs text-fd-muted-foreground">
          {visible.length} 篇文章
        </span>
      </div>

      <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {visible.map((post, index) => (
          <div key={post.url} className="mb-4 break-inside-avoid">
            <Link
              href={post.url}
              className={
                'group flex flex-col rounded-xl border border-fd-border bg-fd-background p-5 transition hover:border-fd-primary/50 hover:shadow-sm' +
                (activeTag === '全部' && index === 0 ? ' bg-fd-card/60' : '')
              }
            >
              {post.cover && (
                <div className="mb-4 aspect-[16/9] overflow-hidden rounded-lg border border-fd-border/70 bg-fd-muted/30">
                  <img
                    src={post.cover}
                    alt={post.title}
                    loading="lazy"
                    className="size-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs text-fd-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" />
                  {post.date}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3.5" />
                  约 {post.readingMinutes} 分钟
                </span>
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-fd-secondary px-2.5 py-0.5 text-[11px] font-medium text-fd-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <h2 className="mt-4 text-base font-semibold leading-7 text-fd-foreground">
                {post.title}
              </h2>
              <p className="mt-2 text-sm leading-7 text-fd-muted-foreground">{post.description}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-fd-muted-foreground">
                <span className="min-w-0 truncate">{post.author}</span>
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-fd-primary">
                  阅读文章
                  <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
