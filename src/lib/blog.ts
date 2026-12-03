import { getCollection, type CollectionEntry } from 'astro:content';
import { getAuthor, authorUrl, type Author } from '../data/authors';
import { getTag, tagUrl, type BlogTag } from '../data/tags';

export type BlogPost = CollectionEntry<'blog'>;

export async function getPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function postUrl(post: BlogPost): string {
  return `/blog/${post.data.slug}`;
}

export function postYear(post: BlogPost): number {
  return post.data.date.getUTCFullYear();
}

/** 只作为小节名存在的一级标题，不应被当作文章标题。 */
const GENERIC_HEADINGS = new Set([
  '介绍',
  '简介',
  '前言',
  '概述',
  '说明',
  '正文',
  '摘要',
  'introduction',
  'overview',
  'summary',
]);

/** 逐行读取 Markdown 正文，跳过围栏代码块，避免把代码里的 # 当作标题。 */
function markdownLines(markdown: string): string[] {
  const lines: string[] = [];
  let fence: string | null = null;
  for (const line of markdown.split('\n')) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (marker) {
      const char = marker[1][0];
      if (fence === null) fence = char;
      else if (fence === char) fence = null;
      continue;
    }
    if (fence === null) lines.push(line);
  }
  return lines;
}

/**
 * 文章标题：从 Markdown 正文的首个一级标题自动生成；
 * 正文没有可用的一级标题时回退到 frontmatter 的 title。
 */
export function postTitle(post: BlogPost): string {
  for (const line of markdownLines(post.body ?? '')) {
    const heading = /^ {0,3}#\s+(.+?)\s*#*\s*$/.exec(line);
    if (!heading) continue;
    const text = plainText(heading[1]);
    if (text && !GENERIC_HEADINGS.has(text.toLowerCase())) return text;
    break;
  }
  return post.data.title;
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatMonthDay(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
  }).format(date);
}


/** 阅读时长估算：中文字符逐字计数、西文按词计数，200 单位/分钟。 */
export function readingMinutes(body: string): number {
  const stripped = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  const cjk = stripped.match(/[\u3400-\u9fff\uf900-\ufaff]/g)?.length ?? 0;
  const words = stripped
    .replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil((cjk + words) / 200));
}

export function readingTime(post: BlogPost): string {
  return `阅读需 ${readingMinutes(post.body ?? '')} 分钟`;
}

export function plainText(markdown: string): string {
  return markdown
    .replace(/^import\s.+$/gm, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}:{3}[^\n]*$/gm, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-+*]|\d+\.)\s+/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function postDescription(post: BlogPost): string {
  return post.data.description ?? plainText(post.body ?? '').slice(0, 160);
}

/** 文章目录内的本地图片，构建后由 Vite 交出可用 URL */
const localImages = import.meta.glob<string>('/src/content/blog/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** 正文中的第一个图片地址：Markdown 图片优先，其次 HTML `<img>`；代码块内的不算。 */
function firstImageSource(markdown: string): string | null {
  for (const line of markdownLines(markdown)) {
    const match =
      /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?/.exec(line) ?? /<img\b[^>]*\bsrc\s*=\s*['"]?([^'"\s>]+)/i.exec(line);
    if (match) return match[1];
  }
  return null;
}

/**
 * 文章配图：取正文第一张图片。
 * 绝对地址与 public 目录路径直接使用，相对路径按文章所在目录解析，找不到则返回 null 由调用方兜底。
 */
export function postImage(post: BlogPost): string | null {
  const source = firstImageSource(post.body ?? '');
  if (!source) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(source) || source.startsWith('//')) return source;
  if (source.startsWith('/')) return source;

  const base = post.filePath ?? post.id;
  try {
    const resolved = new URL(source, `file:///${base.replace(/^\/+/, '')}`).pathname;
    return localImages[resolved] ?? null;
  } catch {
    return null;
  }
}

/** 用文章标识派生 0–255 的稳定数值，供占位封面变化图案，同一篇每次构建结果一致。 */
export function thumbSeed(post: BlogPost): number {
  let hash = 0;
  for (const char of post.data.slug) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 2557;
  return hash;
}

/** 占位封面的字符：标题首字，西文转大写。 */
export function thumbGlyph(post: BlogPost): string {
  const first = [...postTitle(post).trim()][0] ?? '#';
  return first.toUpperCase();
}

export function postTags(post: BlogPost): BlogTag[] {
  return post.data.tags.map(getTag);
}

export function postAuthors(post: BlogPost): Author[] {
  return post.data.authors.map(getAuthor);
}

export function primaryAuthor(post: BlogPost): Author {
  return postAuthors(post)[0] ?? getAuthor('sensen1234');
}

export function getAuthorPosts(posts: BlogPost[], author: Author): BlogPost[] {
  return posts.filter((post) => post.data.authors.includes(author.key));
}

export function getTagPosts(posts: BlogPost[], tag: BlogTag): BlogPost[] {
  return posts.filter((post) => post.data.tags.includes(tag.key));
}

export interface YearGroup {
  year: number;
  posts: BlogPost[];
}

export function groupByYear(posts: BlogPost[]): YearGroup[] {
  const groups = new Map<number, BlogPost[]>();
  for (const post of posts) {
    const year = post.data.date.getUTCFullYear();
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(post);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, list]) => ({ year, posts: list }));
}

export function newerOlder(
  posts: BlogPost[],
  current: BlogPost,
): { newer: BlogPost | null; older: BlogPost | null } {
  const index = posts.findIndex((post) => post.id === current.id);
  return {
    newer: index > 0 ? posts[index - 1] : null,
    older: index >= 0 && index < posts.length - 1 ? posts[index + 1] : null,
  };
}

export function getAuthorList(posts: BlogPost[]): Array<{ author: Author; count: number; url: string }> {
  const authors = new Map<string, Author>();
  for (const post of posts) {
    for (const author of postAuthors(post)) authors.set(author.key, author);
  }
  return [...authors.values()]
    .filter((author) => author.page)
    .map((author) => ({
      author,
      count: getAuthorPosts(posts, author).length,
      url: authorUrl(author),
    }));
}

export function tagsWithCounts(posts: BlogPost[]): Array<{ tag: BlogTag; count: number; url: string }> {
  const tags = new Map<string, BlogTag>();
  for (const post of posts) {
    for (const tag of postTags(post)) tags.set(tag.key, tag);
  }
  return [...tags.values()].map((tag) => ({
    tag,
    count: getTagPosts(posts, tag).length,
    url: tagUrl(tag.key),
  }));
}

