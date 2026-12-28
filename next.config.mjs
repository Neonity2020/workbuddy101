import { createMDX } from 'fumadocs-mdx/next';

const IMAGE_CACHE = 'public, max-age=604800, stale-while-revalidate=2592000';
const OG_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';
const META_CACHE = 'public, max-age=3600, stale-while-revalidate=86400';
const CDN_DAILY_CACHE = 'public, durable, s-maxage=86400, stale-while-revalidate=604800';

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
  },
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 900,
    },
  },
  async headers() {
    return [
      {
        source: '/covers/:path*',
        headers: [{ key: 'Cache-Control', value: IMAGE_CACHE }],
      },
      {
        source: '/workbuddy-mascot.webp',
        headers: [{ key: 'Cache-Control', value: IMAGE_CACHE }],
      },
      {
        source: '/workbuddy-icon.svg',
        headers: [{ key: 'Cache-Control', value: IMAGE_CACHE }],
      },
      {
        source: '/icon.svg',
        headers: [
          { key: 'Cache-Control', value: IMAGE_CACHE },
          { key: 'Netlify-CDN-Cache-Control', value: CDN_DAILY_CACHE },
        ],
      },
      {
        source: '/opengraph-image',
        headers: [
          { key: 'Cache-Control', value: OG_CACHE },
          { key: 'Netlify-CDN-Cache-Control', value: CDN_DAILY_CACHE },
        ],
      },
      {
        source: '/sitemap.xml',
        headers: [
          { key: 'Cache-Control', value: META_CACHE },
          { key: 'Netlify-CDN-Cache-Control', value: CDN_DAILY_CACHE },
        ],
      },
      {
        source: '/robots.txt',
        headers: [
          { key: 'Cache-Control', value: META_CACHE },
          { key: 'Netlify-CDN-Cache-Control', value: CDN_DAILY_CACHE },
        ],
      },
    ];
  },
};

const withMDX = createMDX();

export default withMDX(config);
