/**
 * Pagefind 搜索适配层。
 *
 * 索引与相关性排序由 Astro 社区集成 astro-pagefind 在构建后生成的
 * Pagefind 索引负责；这里仅把 Pagefind 的结果映射为搜索 UI 所需的数据。
 */
export interface SearchEntry {
  type: 'post' | 'heading';
  title: string;
  path: string;
  url: string;
  excerpt: string;
}

interface PagefindPageData {
  url: string;
  excerpt: string;
  meta?: Record<string, string>;
  sub_results?: Array<{
    title: string;
    url: string;
    excerpt?: string;
  }>;
}

interface PagefindSearchResult {
  data(): Promise<PagefindPageData>;
}

interface PagefindModule {
  options?(options: { baseUrl?: string }): Promise<void>;
  search(query: string): Promise<{ results: PagefindSearchResult[] }>;
}

let pagefindPromise: Promise<PagefindModule> | null = null;

export function loadPagefind(): Promise<PagefindModule> {
  if (!pagefindPromise) {
    // 变量 + @vite-ignore：Pagefind 的文件在构建完成后才生成
    const baseUrl = import.meta.env.BASE_URL;
    const pagefindUrl = `${baseUrl}pagefind/pagefind.js`;
    pagefindPromise = import(/* @vite-ignore */ pagefindUrl)
      .then(async (module) => {
        const pagefind = ((module as { default?: PagefindModule }).default ??
          (module as unknown as PagefindModule)) as PagefindModule;
        await pagefind.options?.({ baseUrl });
        return pagefind;
      })
      .catch((error) => {
        pagefindPromise = null;
        throw error;
      });
  }
  return pagefindPromise;
}

function pageTitle(data: PagefindPageData): string {
  return data.meta?.title?.trim() || '博客文章';
}

export async function searchPagefind(query: string): Promise<SearchEntry[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const pagefind = await loadPagefind();
  const search = await pagefind.search(trimmed);
  const pages = await Promise.all(search.results.map((result) => result.data()));

  const entries: SearchEntry[] = [];
  for (const page of pages) {
    const title = pageTitle(page);
    const path = page.meta?.path?.trim() || '博客';
    entries.push({
      type: 'post',
      title,
      path,
      url: page.url,
      excerpt: page.excerpt,
    });

    for (const sub of page.sub_results ?? []) {
      // Pagefind 的第一个 sub_result 是页面自身标题（无 hash），跳过避免重复；
      // 其余带锚点的 sub_result 是正文标题，保留。
      if (!sub.url.includes('#')) continue;
      entries.push({
        type: 'heading',
        title: sub.title,
        path: `${path} › ${title}`,
        url: sub.url,
        excerpt: sub.excerpt || page.excerpt,
      });
    }
  }
  return entries;
}

export function tokenize(query: string): string[] {
  return query
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 将查询词替换为 <mark>；文本先转义，避免把页面内容当 HTML 注入。 */
export function highlightText(text: string, query: string): string {
  const tokens = tokenize(query)
    .filter((token, index, list) => list.indexOf(token) === index)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  if (!tokens.length) return escaped;
  const pattern = new RegExp(`(${tokens.join('|')})`, 'gi');
  return escaped.replace(pattern, '<mark>$1</mark>');
}

export function resultPath(entry: SearchEntry): string {
  return entry.path;
}

/** 与原搜索插件一致：跳转后把关键词带到正文高亮。 */
export function withHighlight(url: string, query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return url;
  const [path, hash] = url.split('#');
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}_highlight=${encodeURIComponent(trimmed)}${hash ? `#${hash}` : ''}`;
}
