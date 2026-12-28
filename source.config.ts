import { defineConfig } from 'fumadocs-mdx/config';
import { remarkCjkEmphasis } from './lib/remark-cjk-emphasis';

export default defineConfig({
  mdxOptions: {
    remarkPlugins: (plugins) => [remarkCjkEmphasis, ...plugins],
  },
});
