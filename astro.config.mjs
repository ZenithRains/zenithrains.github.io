import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkNotula from './src/plugins/remark-notula.mjs';
import rehypeTufteSidenotes from './src/plugins/rehype-tufte-sidenotes.mjs';

export default defineConfig({
  site: 'https://zenithrains.github.io',
  output: 'static',
  markdown: {
    remarkPlugins: [remarkNotula, remarkMath],
    rehypePlugins: [
      rehypeKatex,
      rehypeTufteSidenotes,
    ],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
