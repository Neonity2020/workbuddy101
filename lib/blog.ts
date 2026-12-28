import { blogSource } from '@/lib/source';

export interface BlogPostSummary {
  url: string;
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  cover?: string;
  readingMinutes: number;
}

export async function getBlogPosts(): Promise<BlogPostSummary[]> {
  const posts = await Promise.all(
    blogSource.getPages().map(async (page) => {
      const structuredData = await page.data.structuredData();
      const contentLength = structuredData.contents
        .map((item) => item.content)
        .join('')
        .length;

      return {
        url: page.url,
        title: page.data.title ?? '',
        description: page.data.description ?? '',
        date: page.data.date,
        author: page.data.author,
        tags: page.data.tags,
        cover: page.data.cover,
        readingMinutes: Math.max(1, Math.round(contentLength / 350)),
      };
    }),
  );

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}
