/** 交互增强：主题切换/移动导航在各自脚本里，本文件只处理正文增强。 */

// ─────────────────────────────────────────────────────────────
// 页面切换（MPA 版）· 离场过渡
//
// 整页加载没有"旧页淡出"，是切换感的主要来源：点击后画面直接跳帧。
// 这里在站内链接点击时先给 .site-root 挂 .is-leaving 淡到页面底色，
// 过渡结束再真正跳转；新页面由 CSS 的 navbar-enter / page-enter / footer-enter 接管。
//
// 守卫：组合键 / 中右键 / target=_blank / download / 外链 / 同页锚点 一律不接管，
// 保持浏览器原生行为；prefers-reduced-motion 下完全不拦截。
// ─────────────────────────────────────────────────────────────
const SITE_ROOT = document.querySelector<HTMLElement>('.site-root');
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

if (SITE_ROOT) {
  let leaving = false;

  // 离场时长直接读 CSS 令牌，避免在 JS 里再写死一份
  const exitDuration = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--duration-base').trim();
    const ms = Number.parseFloat(raw);
    return Number.isFinite(ms) && ms > 0 ? ms : 220;
  };

  const shouldTransition = (event: MouseEvent, link: HTMLAnchorElement) => {
    if (event.defaultPrevented) return false;
    if (event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    if (link.dataset.noTransition !== undefined) return false;

    const url = new URL(link.href, window.location.href);
    // 只接管同源页面导航；同页（path + query 相同）交给浏览器处理锚点
    if (url.origin !== window.location.origin) return false;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return false;

    return true;
  };

  document.addEventListener('click', (event) => {
    if (leaving || REDUCED_MOTION.matches) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link || !shouldTransition(event, link)) return;

    event.preventDefault();
    leaving = true;

    const href = link.href;
    SITE_ROOT.classList.add('is-leaving');

    // 过渡结束再跳转；setTimeout 保证即使动画被禁用也一定导航
    window.setTimeout(() => window.location.assign(href), exitDuration());
  });

  // 从 bfcache 返回（后退/前进）时恢复视口，避免停留在淡出状态
  window.addEventListener('pageshow', () => {
    leaving = false;
    SITE_ROOT.classList.remove('is-leaving');
  });
}


// 代码块复制按钮：把 <pre> 内容写入剪贴板。
for (const pre of document.querySelectorAll<HTMLElement>('.markdown pre')) {
  if (pre.querySelector('.code-copy-button')) continue;
  const code = pre.querySelector('code');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy-button';
  button.setAttribute('aria-label', '复制代码到剪贴板');
  button.title = '复制';
  button.innerHTML = `
    <span class="code-copy-button__copy">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h11v13H8zM5 3h11v3H8v10H5z" fill="none" stroke="currentColor" stroke-width="1.7"></path></svg>
    </span>
    <span class="code-copy-button__success">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="2"></path></svg>
    </span>`;

  const copy = async () => {
    const text = code?.textContent ?? pre.textContent ?? '';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    button.classList.add('code-copy-button--copied');
    button.setAttribute('aria-label', '已复制');
    window.setTimeout(() => {
      button.classList.remove('code-copy-button--copied');
      button.setAttribute('aria-label', '复制代码到剪贴板');
    }, 2000);
  };

  button.addEventListener('click', copy);
  pre.append(button);
}

// 支持从搜索结果跳转时携带 ?_highlight=关键词，高亮正文中的命中片段。
const params = new URLSearchParams(window.location.search);
const highlight = params.get('_highlight');
if (highlight) {
  const terms = highlight
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (terms.length) {
    const pattern = new RegExp(`(${terms.join('|')})`, 'gi');
    const walker = document.createTreeWalker(document.querySelector('.markdown') ?? document.body, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue?.trim() && !['SCRIPT', 'STYLE', 'MARK'].includes(node.parentElement?.tagName ?? '')) {
        nodes.push(node as Text);
      }
      node = walker.nextNode();
    }
    for (const textNode of nodes) {
      const text = textNode.nodeValue ?? '';
      if (!pattern.test(text)) {
        pattern.lastIndex = 0;
        continue;
      }
      pattern.lastIndex = 0;
      const fragment = document.createDocumentFragment();
      let cursor = 0;
      for (const match of text.matchAll(pattern)) {
        const index = match.index ?? 0;
        fragment.append(text.slice(cursor, index));
        const mark = document.createElement('mark');
        mark.textContent = match[0];
        fragment.append(mark);
        cursor = index + match[0].length;
      }
      fragment.append(text.slice(cursor));
      textNode.replaceWith(fragment);
    }
  }
}
