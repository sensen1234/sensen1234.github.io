import { SITE } from '../data/site';
import {
  highlightText,
  searchPagefind,
  withHighlight,
  type SearchEntry,
} from './search-shared';

const page = document.querySelector<HTMLElement>('[data-search-page]');
if (page) {
  const title = page.querySelector<HTMLElement>('[data-search-page-title]');
  const input = page.querySelector<HTMLInputElement>('[data-search-page-input]');
  const count = page.querySelector<HTMLElement>('[data-search-page-count]');
  const resultsRoot = page.querySelector<HTMLElement>('[data-search-page-results]');

  if (title && input && count && resultsRoot) {
    const initial = new URLSearchParams(window.location.search).get('q') ?? '';
    input.value = initial;
    let version = 0;
    let debounceTimer = 0;

    const renderResult = (entry: SearchEntry, query: string): HTMLElement => {
      const article = document.createElement('article');
      article.className = 'search-result-item';

      const heading = document.createElement('h2');
      const link = document.createElement('a');
      link.href = withHighlight(entry.url, query);
      link.innerHTML = highlightText(entry.title, query);
      heading.append(link);

      const path = document.createElement('p');
      path.className = 'search-result-item-path';
      path.innerHTML = highlightText(entry.path, query);

      article.append(heading, path);
      if (entry.excerpt) {
        const summary = document.createElement('p');
        summary.className = 'search-result-item-summary';
        // Pagefind 已对正文做 HTML 转义，只注入 <mark> 高亮
        summary.innerHTML = entry.excerpt;
        article.append(summary);
      }
      return article;
    };

    const render = async (query: string) => {
      const trimmed = query.trim();
      document.title = trimmed
        ? `“${trimmed}”的搜索结果 | ${SITE.title}`
        : `搜索 | ${SITE.title}`;
      title.textContent = trimmed ? `“${trimmed}”的搜索结果` : '搜索';
      resultsRoot.replaceChildren();

      if (!trimmed) {
        count.textContent = '输入关键词开始搜索';
        return;
      }

      const current = ++version;
      count.textContent = '正在搜索…';
      try {
        const results = await searchPagefind(trimmed);
        if (current !== version) return;
        count.textContent = `共找到 ${results.length} 条结果`;
        if (!results.length) {
          const empty = document.createElement('p');
          empty.textContent = '没有找到相关结果，试试其他关键词。';
          resultsRoot.append(empty);
          return;
        }
        for (const entry of results) resultsRoot.append(renderResult(entry, trimmed));
      } catch {
        if (current !== version) return;
        count.textContent = '搜索索引暂不可用';
        const error = document.createElement('p');
        error.textContent = '请先运行 npm run build 生成 Pagefind 索引，然后刷新页面重试。';
        resultsRoot.append(error);
      }
    };

    const update = (value: string, updateUrl = true) => {
      if (updateUrl) {
        const params = new URLSearchParams(window.location.search);
        if (value.trim()) params.set('q', value.trim());
        else params.delete('q');
        const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`;
        window.history.replaceState(null, '', next);
      }
      void render(value);
    };

    input.addEventListener('input', () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => update(input.value), 150);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        update(input.value);
      }
    });

    void render(initial);
  }
}
