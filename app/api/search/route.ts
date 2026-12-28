import { source, blogSource } from '@/lib/source';
import { createSearchAPI } from 'fumadocs-core/search/server';

export const { GET } = createSearchAPI('advanced', {
  indexes: async () => {
    const pages = [...source.getPages(), ...blogSource.getPages()];
    return Promise.all(
      pages.map(async (page) => ({
        id: page.url,
        title: page.data.title ?? '',
        description: page.data.description,
        url: page.url,
        breadcrumbs: page.url.startsWith('/blogs') ? ['博客'] : ['文档'],
        structuredData: await page.data.structuredData(),
      })),
    );
  },
});
