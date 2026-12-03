/**
 * 博客首页筛选：年份 + 标签，纯前端过滤（文章数量有限，无需额外路由），
 * 当前筛选条件同步到 URL 查询串，便于分享或刷新后保持。
 */

export {};

type FilterName = 'year' | 'tag';

const root = document.querySelector<HTMLElement>('[data-blog-filter]');
const list = document.querySelector<HTMLElement>('[data-post-list]');
const empty = document.querySelector<HTMLElement>('[data-post-empty]');

if (root && list) {
  const items = [...list.querySelectorAll<HTMLElement>('[data-year]')];
  const options = [...root.querySelectorAll<HTMLButtonElement>('button[data-filter]')];
  const clear = document.querySelector<HTMLButtonElement>('[data-clear-filter]');
  const state: Record<FilterName, string> = { year: '', tag: '' };

  const tagsOf = (item: HTMLElement) => (item.dataset.tags ?? '').split(' ').filter(Boolean);

  const matches = (item: HTMLElement, probe: Record<FilterName, string>) =>
    (!probe.year || item.dataset.year === probe.year) && (!probe.tag || tagsOf(item).includes(probe.tag));

  const probeOf = (name: FilterName, value: string): Record<FilterName, string> => {
    const probe: Record<FilterName, string> = { year: state.year, tag: state.tag };
    probe[name] = value;
    return probe;
  };

  const initial = new URLSearchParams(window.location.search);
  for (const name of ['year', 'tag'] as const) {
    const value = initial.get(name) ?? '';
    if (options.some((option) => option.dataset.filter === name && option.dataset.value === value)) {
      state[name] = value;
    }
  }

  // 首次渲染由整页 page-enter 负责；之后再变化才播放"离场 → 入场"两段动效
  let hasRendered = false;
  let lastVisibleKey = '';
  let swapTimer = 0;
  const indexOf = new Map(items.map((item, index) => [item, index] as const));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 离场时长直接读 CSS 令牌，与整页离场（.site-root）共用同一个来源
  const exitDuration = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--duration-base').trim();
    const ms = Number.parseFloat(raw);
    return Number.isFinite(ms) && ms > 0 ? ms : 220;
  };

  const applyVisibility = (visibleItems: HTMLElement[]) => {
    const visible = new Set(visibleItems);
    for (const item of items) item.hidden = !visible.has(item);
    if (empty) empty.hidden = visibleItems.length > 0;
  };

  /** 入场：复用整页的 page-enter（10px 上浮 + --duration-page / --ease-out），逐条错峰 */
  const playEnter = (visibleItems: HTMLElement[]) => {
    visibleItems.forEach((item, index) => {
      // 超过 8 条不再继续叠加延迟，避免长列表整体变慢
      item.style.setProperty('--enter-index', String(Math.min(index, 8)));
    });

    list.classList.remove('is-filtering');
    // 同一帧内移除 → 回流 → 添加，浏览器不绘制中间态，因此不会闪
    void list.offsetWidth;
    list.classList.add('is-filtering');
  };

  const apply = () => {
    const visibleItems = items.filter((item) => matches(item, state));
    const key = visibleItems.map((item) => indexOf.get(item)).join(',');

    for (const option of options) {
      const name = option.dataset.filter as FilterName;
      const value = option.dataset.value ?? '';
      option.setAttribute('aria-pressed', String(value === state[name]));

      // 每项数字按另一维度的当前条件重算，直观显示选中后还剩多少篇
      const count = items.filter((item) => matches(item, probeOf(name, value))).length;
      const counter = option.querySelector<HTMLElement>('[data-count]');
      if (counter) counter.textContent = String(count);
      // 无结果的选项压淡但保持可点，避免用户被锁死在当前筛选里
      option.dataset.empty = String(count === 0 && value !== state[name]);
    }

    // 上一次未完成的离场先取消，避免快速连点时排队播放
    window.clearTimeout(swapTimer);

    // 首次渲染 / 减少动效 / 结果集未变：直接落位，不播切换动效
    if (!hasRendered || reducedMotion.matches || key === lastVisibleKey) {
      applyVisibility(visibleItems);
      list.classList.remove('is-leaving', 'is-filtering');
      hasRendered = true;
      lastVisibleKey = key;
      return;
    }

    hasRendered = true;
    lastVisibleKey = key;

    // 与整页切换同构：先离场淡出（--duration-base / --ease-in-out），
    // 换掉内容后再入场（page-enter：--duration-page / --ease-out）
    list.classList.remove('is-filtering');
    list.classList.add('is-leaving');

    swapTimer = window.setTimeout(() => {
      applyVisibility(visibleItems);
      list.classList.remove('is-leaving');
      playEnter(visibleItems);
    }, exitDuration());
  };

  const syncUrl = () => {
    const query = new URLSearchParams();
    if (state.year) query.set('year', state.year);
    if (state.tag) query.set('tag', state.tag);
    const search = query.toString();
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
  };

  const update = () => {
    apply();
    syncUrl();
  };

  root.addEventListener('click', (event) => {
    const option = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-filter]');
    if (!option) return;
    const name = option.dataset.filter as FilterName;
    const value = option.dataset.value ?? '';
    // 再次点击已选中的项等同于取消该维度筛选
    state[name] = value && state[name] !== value ? value : '';
    update();
  });

  clear?.addEventListener('click', () => {
    state.year = '';
    state.tag = '';
    update();
  });

  apply();
}
