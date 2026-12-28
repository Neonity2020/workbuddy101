import { source, blogSource } from '@/lib/source';
import { absoluteUrl, siteConfig } from '@/lib/site';

export const dynamic = 'force-static';

export async function GET() {
  const pages = [...source.getPages(), ...blogSource.getPages()];
  const sections = await Promise.all(
    pages.map(async (page) => {
      const structuredData = await page.data.structuredData();
      const body = structuredData.contents
        .map((entry) => entry.content)
        .filter(Boolean)
        .join('\n\n');

      return [
        `# ${page.data.title ?? ''}`,
        `URL: ${absoluteUrl(page.url)}`,
        page.data.description ? `Description: ${page.data.description}` : '',
        '',
        body,
      ]
        .filter((line, index) => line !== '' || index > 2)
        .join('\n');
    }),
  );

  const content = [
    `# ${siteConfig.name} — Full Text`,
    '',
    `> ${siteConfig.description}`,
    `> ${siteConfig.url} · 作者：${siteConfig.author} · 个人实践笔记，非官方站点`,
    '',
    '---',
    '',
    ...sections.flatMap((section) => [section, '', '---', '']),
  ].join('\n');

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
