import { source, blogSource } from '@/lib/source';
import { createSearchAPI } from 'fumadocs-core/search/server';

const searchAPI = createSearchAPI('advanced', {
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

const SEARCH_VARY = 'query=query|tag|locale|limit|mode';
const SEARCH_BROWSER_CACHE = 'public, max-age=300, stale-while-revalidate=86400';
const SEARCH_CDN_CACHE = 'public, durable, s-maxage=86400, stale-while-revalidate=604800';

export async function GET(request: Request) {
  const response = await searchAPI.GET(request);
  const headers = new Headers(response.headers);

  // 同一 URL 每次响应保持一致的 Netlify-Vary，防止无关参数打散缓存键
  headers.set('Netlify-Vary', SEARCH_VARY);

  if (response.ok) {
    headers.set('Cache-Control', SEARCH_BROWSER_CACHE);
    headers.set('Netlify-CDN-Cache-Control', SEARCH_CDN_CACHE);
  } else {
    headers.set('Cache-Control', 'no-store');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
