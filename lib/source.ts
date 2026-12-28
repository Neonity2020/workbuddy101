import { defineDocs } from 'fumadocs-mdx/macro';
import { pageSchema } from 'fumadocs-core/source/schema';
import { loader } from 'fumadocs-core/source';
import { z } from 'zod';

const docs = defineDocs({
  dir: 'content/docs',
});

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: '/docs',
});

const blogs = defineDocs({
  dir: 'content/blogs',
  docs: {
    schema: pageSchema.extend({
      date: z.string().date(),
      author: z.string().default('Neonity'),
      tags: z.array(z.string()).default([]),
      cover: z.string().optional(),
    }),
  },
});

export const blogSource = loader(blogs.toFumadocsSource(), {
  baseUrl: '/blogs',
});
