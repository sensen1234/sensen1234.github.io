import {
  highlightText,
  resultPath,
  searchPagefind,
  withHighlight,
  type SearchEntry,
} from './search-shared';

const root = document.querySelector<HTMLElement>('[data-search-root]');
if (root) {
  const bar = root.querySelector<HTMLElement>('[data-search-bar]');
  const input = root.querySelector<HTMLInputElement>('[data-search-input]');
  const dropdown = root.querySelector<HTMLElement>('[data-search-dropdown]');
  const clearButton = root.querySelector<HTMLButtonElement>('[data-search-clear]');
  const loadingRing = root.querySelector<HTMLElement>('[data-search-loading]');

  if (bar && input && dropdown) {
    let results: SearchEntry[] = [];
    let cursor = -1;
    let opened = false;
    let searchVersion = 0;
    let debounceTimer = 0;

    const optionId = (index: number) => `search-option-${index}`;

    const setLoading = (value: boolean) => {
      bar.classList.toggle('search-loading', value);
      if (loadingRing) loadingRing.hidden = !value;
    };

    const close = (options: { blur?: boolean } = {}) => {
      searchVersion += 1;
      opened = false;
      dropdown.hidden = true;
      bar.classList.remove('focused');
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      cursor = -1;
      setLoading(false);
      if (options.blur) input.blur();
    };

    const open = () => {
      opened = true;
      dropdown.hidden = false;
      bar.classList.add('focused');
      input.setAttribute('aria-expanded', 'true');
    };

    const updateClear = () => {
      if (clearButton) clearButton.hidden = input.value.length === 0;
    };

    const updateActiveDescendant = () => {
      if (cursor >= 0) input.setAttribute('aria-activedescendant', optionId(cursor));
      else input.removeAttribute('aria-activedescendant');
    };

    const setCursor = (index: number) => {
      if (!results.length) return;
      cursor = (index + results.length) % results.length;
      [...dropdown.querySelectorAll<HTMLElement>('.suggestion')].forEach((element, elementIndex) => {
        element.classList.toggle('cursor', elementIndex === cursor);
        element.setAttribute('aria-selected', elementIndex === cursor ? 'true' : 'false');
      });
      updateActiveDescendant();
    };

    const renderEmpty = (message: string) => {
      dropdown.replaceChildren();
      const empty = document.createElement('div');
      empty.className = 'noResults';
      empty.innerHTML = `
        <svg class="noResultsIcon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="m20 20-3.5-3.5"></path>
        </svg>
        <span>${message}</span>`;
      dropdown.append(empty);
      open();
    };

    const render = (query: string) => {
      dropdown.replaceChildren();
      cursor = results.length ? 0 : -1;

      if (!results.length) {
        renderEmpty('没有找到相关结果');
        return;
      }

      results.forEach((entry, index) => {
        const suggestion = document.createElement('div');
        suggestion.className = 'suggestion';
        suggestion.id = optionId(index);
        suggestion.setAttribute('role', 'option');
        suggestion.setAttribute('aria-selected', index === cursor ? 'true' : 'false');
        if (index === cursor) suggestion.classList.add('cursor');
        suggestion.innerHTML = `
          <span class="hitIcon">${entry.type === 'heading'
            ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5v14M19 5v14M5 12h14"></path></svg>'
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h8l4 4v16H6z"></path><path d="M14 2v4h4M9 11h6M9 15h6"></path></svg>'}</span>
          <span class="hitWrapper">
            <span class="hitTitle">${highlightText(entry.title, query)}</span>
            <span class="hitPath">${highlightText(resultPath(entry), query)}</span>
          </span>
          <span class="hitAction">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"></path><path d="M4 9h10a6 6 0 0 1 0 12h-1"></path></svg>
          </span>`;
        suggestion.addEventListener('click', () => {
          window.location.href = withHighlight(entry.url, query);
        });
        suggestion.addEventListener('pointerenter', () => setCursor(index));
        dropdown.append(suggestion);
      });

      const footer = document.createElement('div');
      footer.className = 'hitFooter';
      const all = document.createElement('a');
      all.href = `${import.meta.env.BASE_URL}search?q=${encodeURIComponent(query.trim())}`;
      all.textContent = '查看全部结果';
      footer.append(all);
      dropdown.append(footer);

      open();
      updateActiveDescendant();
    };

    const performSearch = async (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) {
        close();
        return;
      }

      const version = ++searchVersion;
      setLoading(true);
      try {
        const found = await searchPagefind(trimmed);
        if (version !== searchVersion) return;
        results = found.slice(0, 8);
        render(trimmed);
      } catch {
        if (version !== searchVersion) return;
        results = [];
        renderEmpty('搜索索引暂不可用，请先运行 npm run build。');
      } finally {
        if (version === searchVersion) setLoading(false);
      }
    };

    const scheduleSearch = () => {
      window.clearTimeout(debounceTimer);
      // 立即作废上一次尚未返回的搜索，避免旧结果短暂覆盖新输入
      searchVersion += 1;
      updateClear();
      if (!input.value.trim()) {
        close();
        return;
      }
      bar.classList.add('focused');
      debounceTimer = window.setTimeout(() => void performSearch(input.value), 120);
    };

    input.addEventListener('focus', () => {
      bar.classList.add('focused');
      if (input.value.trim()) void performSearch(input.value);
    });

    input.addEventListener('input', scheduleSearch);

    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!opened && input.value.trim()) {
          void performSearch(input.value);
          return;
        }
        setCursor(cursor + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor(cursor - 1);
      } else if (event.key === 'Enter') {
        if (opened && cursor >= 0 && results[cursor]) {
          event.preventDefault();
          window.location.href = withHighlight(results[cursor].url, input.value);
        }
      } else if (event.key === 'Escape') {
        event.preventDefault();
        close({ blur: true });
      }
    });

    if (clearButton) {
      clearButton.addEventListener('click', () => {
        input.value = '';
        input.focus();
        updateClear();
        close();
      });
    }

    dropdown.addEventListener('pointerdown', (event) => event.preventDefault());

    document.addEventListener('pointerdown', (event) => {
      if (!root.contains(event.target as Node)) close();
    });

    document.addEventListener('keydown', (event) => {
      const target = event.target as HTMLElement;
      const isTyping =
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === 'k') {
        event.preventDefault();
        input.focus();
        input.select();
      } else if (event.key === 'Escape' && opened) {
        close({ blur: true });
      } else if (event.key === '/' && !isTyping) {
        event.preventDefault();
        input.focus();
      }
    });
  }
}

