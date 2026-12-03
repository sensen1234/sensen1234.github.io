import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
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
