import { source, blogSource } from '@/lib/source';
import { absoluteUrl } from '@/lib/site';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    {
      url: absoluteUrl('/'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: absoluteUrl('/blogs'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...source.getPages().map((page) => ({
      url: absoluteUrl(page.url),
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...blogSource.getPages().map((page) => ({
      url: absoluteUrl(page.url),
      lastModified: new Date(page.data.date),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
