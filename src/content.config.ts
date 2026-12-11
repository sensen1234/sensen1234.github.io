import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/blog',
    /**
     * 默认实现直接拿 frontmatter 里的 slug 当条目 id。
     * `slug: 2026-12-11` 这种没加引号的值会被 YAML 解析成 Date，
     * Astro 内部再对 id 调 .endsWith 时就抛 `id.endsWith is not a function`。
     * 这里提前拦一道，把错误指回具体文件。
     */
    generateId: ({ data, entry }) => {
      const slug = data.slug;
      if (typeof slug === 'string') return slug;
      throw new Error(
        `文章 ${entry} 的 slug 必须是字符串，当前被 YAML 解析成了 ${
          Object.prototype.toString.call(slug) === '[object Date]' ? '日期' : typeof slug
        }（${String(slug)}）。日期样式的值请加引号，例如 slug: "2026-12-11"。`,
      );
    },
  }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    date: z.coerce.date(),
    authors: z.array(z.string()).default(['sensen1234']),
    tags: z.array(z.string()).default([]),
    description: z.string().optional(),
    /** 在首页/列表摘要处截断正文，配合摘要标记使用 */
    truncate: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
