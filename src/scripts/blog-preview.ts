/**
 * 博客目录右侧正文预览（仅在悬停 / 聚焦文章条目时出现）。
 *
 * 正文在构建期由 Astro content collection 的 <Content /> 渲染进每个条目的
 * <template data-preview-body>；这里只在悬停 / 聚焦时克隆进预览栏。
 * - 不新增字段：正文就是文章页同一份 Markdown/MDX 渲染结果；
 * - 预览是 aria-hidden + inert 的视觉层，不参与读屏和 Tab；
 * - 空闲态面板带 hidden（display:none）：既不显示空容器，网格也不为它预留列，
 *   页面右侧不留空占位；悬停到条目才淡入，移出后淡出并回收占位；
 * - 左侧列表宽度固定，预览出现/消失都不会挤动列表；
 * - 正文用 CSS max-height 截断，超出时底部渐隐；短正文不渐隐；
 * - 窄屏由 CSS 隐藏，列表自身信息完整。
 */

export {};

/** 与 .blog-hover-preview 淡出时长对应；仅用于淡出结束后回收占位 */
const FADE_MS = 180;

const list = document.querySelector<HTMLElement>('[data-post-list]');
const panel = document.querySelector<HTMLElement>('[data-blog-preview]');
const empty = document.querySelector<HTMLElement>('[data-post-empty]');

if (list && panel) {
  const previewMd = panel.querySelector<HTMLElement>('[data-preview-md]');

  if (previewMd) {
    // 无悬停能力（触摸）或窄屏（CSS 已隐藏预览栏）时不接管指针事件，
    // 避免触摸端点了卡片却收不回去。
    const canPreview = window.matchMedia('(hover: hover) and (min-width: 1101px)');

    let activeItem: HTMLElement | null = null;
    let hideTimer = 0;

    const showPanel = () => {
      window.clearTimeout(hideTimer);

      if (!panel.hidden) {
        panel.dataset.state = 'active';
        return;
      }

      panel.hidden = false;
      // 先以 opacity:0 落入版面，下一帧再切 active，淡入过渡才会真正播放
      window.requestAnimationFrame(() => {
        panel.dataset.state = 'active';
      });
    };

    /** 淡出结束后再补 hidden，让网格列在动画结束后回收 */
    const hidePanel = () => {
      const settle = () => {
        panel.hidden = true;
        previewMd.hidden = true;
        previewMd.replaceChildren();
        delete previewMd.dataset.overflow;
      };

      if (panel.hidden) {
        settle();
        return;
      }

      panel.dataset.state = 'idle';
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(settle, FADE_MS);
    };

    const setActive = (item: HTMLElement) => {
      if (item === activeItem || item.hidden) return;

      const template = item.querySelector<HTMLTemplateElement>('template[data-preview-body]');
      if (!template) return;

      const link = item.querySelector<HTMLAnchorElement>('.post-list__title a');
      const articleUrl = link?.href;

      activeItem = item;

      const fragment = template.content.cloneNode(true) as DocumentFragment;
      // 预览是纯视觉片段：不执行正文里的脚本，也不把 style 注入全局。
      fragment.querySelectorAll('script, style').forEach((node) => node.remove());

      previewMd.replaceChildren(fragment);
      previewMd.hidden = false;
      previewMd.dataset.overflow = 'false';

      // 相对图片按文章页地址解析，避免插到目录页后路径错误。
      if (articleUrl) {
        const base = new URL(articleUrl);
        previewMd.querySelectorAll<HTMLImageElement>('img[src]').forEach((image) => {
          const src = image.getAttribute('src');
          if (src && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(src)) {
            image.src = new URL(src, base).href;
          }
        });
      }

      const syncOverflow = () => {
        if (previewMd.hidden) return;
        previewMd.dataset.overflow = String(previewMd.scrollHeight > previewMd.clientHeight + 1);
      };

      requestAnimationFrame(syncOverflow);

      // 图片解码后高度可能变化，补一次溢出判断。
      previewMd.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
        if (!image.complete) image.addEventListener('load', syncOverflow, { once: true });
      });

      showPanel();
    };

    const clearActive = () => {
      activeItem = null;
      hidePanel();
    };

    list.addEventListener('pointerover', (event) => {
      if (!canPreview.matches) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const item = target.closest<HTMLElement>('.post-list__item');
      if (item && list.contains(item)) setActive(item);
    });

    list.addEventListener('pointerleave', clearActive);

    // 键盘可达：聚焦到条目同样展示预览
    list.addEventListener('focusin', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const item = target.closest<HTMLElement>('.post-list__item');
      if (item && list.contains(item)) setActive(item);
    });

    list.addEventListener('focusout', (event) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || !list.contains(next)) clearActive();
    });

    // 视口切到「预览不可用」区间时立刻收起，避免留下看不见却占位的面板
    canPreview.addEventListener('change', () => {
      if (!canPreview.matches) clearActive();
    });

    // 筛选脚本只切换 hidden 属性；这里观察结果，避免预览停留在已被筛掉的条目上。
    const syncWithFilter = () => {
      if (empty && !empty.hidden) {
        clearActive();
        return;
      }

      if (activeItem?.hidden) clearActive();
    };

    const observer = new MutationObserver(syncWithFilter);
    observer.observe(list, {
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });

    if (empty) {
      observer.observe(empty, {
        attributes: true,
        attributeFilter: ['hidden'],
      });
    }

    syncWithFilter();
  }
}
