/**
 * 绿色文字「打字机」动效 —— 主页首屏与博客目录页共用。
 *
 * 节奏参数见 TIMING：
 *   - 逐字打出约 145ms/字
 *   - 整句停留约 540ms
 *   - 删除速度约为打出的两倍（65ms/字）
 *   - 删空后停顿约 640ms 再打下一句
 *   - 光标 | 常亮，不做闪烁
 *
 * 两种用法：
 *   data-loop="false"  主页——只打一遍，打完即停留在完整文案（主标题不自我删除）
 *   data-loop="true"   博客目录页——在两条短语之间循环
 *
 * 本脚本只改可见文本，不参与任何配色；
 * prefers-reduced-motion 下直接展示完整文案并隐藏光标。
 */

const TIMING = {
  /** 逐字打出 */
  type: 145,
  /** 整句停留 */
  hold: 540,
  /** 逐字删除 */
  delete: 65,
  /** 删空后到下句开始前的停顿 */
  gap: 640,
} as const;

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function readPhrases(root: HTMLElement): string[] {
  try {
    const parsed: unknown = JSON.parse(root.dataset.phrases ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

function initTypewriter(root: HTMLElement): void {
  // 防止同一节点被重复初始化（例如将来接入客户端路由时）
  if (root.dataset.typewriterReady === 'true') return;
  root.dataset.typewriterReady = 'true';

  const textEl = root.querySelector<HTMLElement>('[data-typewriter-text]');
  if (!textEl) return;

  const cursorEl = root.querySelector<HTMLElement>('[data-typewriter-cursor]');
  const phrases = readPhrases(root);
  if (phrases.length === 0) return;

  // 降低动态偏好：停在首句，不启动动效
  if (reducedMotionQuery.matches) {
    textEl.textContent = phrases[0];
    if (cursorEl) cursorEl.hidden = true;
    return;
  }

  const loop = root.dataset.loop === 'true';

  if (!loop && phrases.length === 1) {
    // 主页：单句只打一遍，不需要删除与循环
    void (async () => {
      textEl.textContent = '';
      await wait(TIMING.gap);
      const phrase = phrases[0];
      for (let i = 1; i <= phrase.length; i += 1) {
        textEl.textContent = phrase.slice(0, i);
        await wait(TIMING.type);
      }
    })();
    return;
  }

  let index = 0;

  void (async () => {
    for (;;) {
      const phrase = phrases[index];

      // 每轮开头先清空，等停顿结束再开始打字
      textEl.textContent = '';
      await wait(TIMING.gap);
      for (let i = 1; i <= phrase.length; i += 1) {
        textEl.textContent = phrase.slice(0, i);
        await wait(TIMING.type);
      }

      await wait(TIMING.hold);

      // 删除比打出更快
      for (let i = phrase.length - 1; i >= 0; i -= 1) {
        textEl.textContent = phrase.slice(0, i);
        await wait(TIMING.delete);
      }

      index = (index + 1) % phrases.length;
      if (!loop) break;
    }
  })();
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

document.querySelectorAll<HTMLElement>('[data-typewriter]').forEach(initTypewriter);
