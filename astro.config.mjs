// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import pagefind from 'astro-pagefind';
import remarkDirective from 'remark-directive';
import remarkAdmonitions from './src/plugins/remark-admonitions.mjs';

export default defineConfig({
  // 自定义域名（apex 根域），站点部署在根路径 '/'，因此不需要设置 base
  site: 'https://mino.wiki',
  trailingSlash: 'ignore',
  // 站内链接悬停时预取目标 HTML：MPA 整页跳转前的空档因此明显变短
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: {
    format: 'directory',
  },
  integrations: [mdx(), react(), pagefind()],
  markdown: {
    // 代码高亮使用 Prism 模式，与站点既有配色保持一致
    syntaxHighlight: 'prism',
    // remark-directive 负责解析 ::: 容器，remarkAdmonitions 把它变成提示框
    remarkPlugins: [remarkDirective, remarkAdmonitions],
  },
});
