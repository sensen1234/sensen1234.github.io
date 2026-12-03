const navbar = document.querySelector<HTMLElement>('[data-navbar]');

if (navbar) {
  const toggle = navbar.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const closeButton = navbar.querySelector<HTMLButtonElement>('[data-nav-close]');
  const backdrop = navbar.querySelector<HTMLElement>('[data-nav-backdrop]');
  const panel = navbar.querySelector<HTMLElement>('[data-nav-panel]');
  const items = navbar.querySelector<HTMLElement>('.navbar-sidebar__items');
  const backButton = navbar.querySelector<HTMLButtonElement>('[data-nav-back]');
  const hasSecondary = navbar.dataset.hasSecondary === 'true';
  const links = panel ? [...panel.querySelectorAll<HTMLAnchorElement>('a[href]')] : [];

  let isOpen = false;
  let previousOverflow = '';
  let previousFocus: HTMLElement | null = null;

  const showSecondary = () => items?.classList.add('navbar-sidebar__items--show-secondary');
  const showPrimary = () => items?.classList.remove('navbar-sidebar__items--show-secondary');

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    previousFocus = document.activeElement as HTMLElement | null;
    navbar.classList.add('navbar-sidebar--show');
    toggle?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (hasSecondary) showSecondary();
    else showPrimary();
    window.setTimeout(() => closeButton?.focus(), 30);
  };

  const close = (returnFocus = true) => {
    if (!isOpen) return;
    isOpen = false;
    navbar.classList.remove('navbar-sidebar--show');
    toggle?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
    document.body.style.overflow = previousOverflow;
    if (returnFocus) (previousFocus ?? toggle)?.focus();
  };

  toggle?.addEventListener('click', () => (isOpen ? close() : open()));
  closeButton?.addEventListener('click', () => close());
  backdrop?.addEventListener('click', () => close());
  backButton?.addEventListener('click', () => {
    showPrimary();
    toggle?.focus();
  });
  links.forEach((link) => link.addEventListener('click', () => close(false)));

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab' || !panel) return;
    const focusable = [
      ...panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const media = window.matchMedia('(min-width: 997px)');
  const handleChange = () => {
    if (media.matches) close(false);
  };
  media.addEventListener('change', handleChange);
}
