const STORAGE_KEY = 'theme';
const root = document.documentElement;

function applyTheme(theme: 'light' | 'dark') {
  root.setAttribute('data-theme', theme);
  for (const toggle of document.querySelectorAll<HTMLButtonElement>('.theme-toggle')) {
    const isDark = theme === 'dark';
    const label = `切换浅色/暗黑模式（当前为${isDark ? '深色' : '浅色'}模式）`;
    toggle.setAttribute('aria-checked', String(isDark));
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  }
}

function currentTheme(): 'light' | 'dark' {
  return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

applyTheme(currentTheme());

for (const toggle of document.querySelectorAll<HTMLButtonElement>('.theme-toggle')) {
  toggle.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* 隐私模式下忽略 */
    }
  });
}
