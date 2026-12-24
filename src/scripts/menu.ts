import { createOverlay, isPlainClick } from './overlay';

const dialog = document.querySelector<HTMLDialogElement>('dialog[data-menu]');
const opener = document.querySelector<HTMLAnchorElement>('[data-menu-open]');

if (dialog && opener) {
  const overlay = createOverlay(dialog, 'menu');
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', (event) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    overlay.open(opener);
  });

  dialog.querySelector('[data-close]')?.addEventListener('click', () => overlay.close());

  dialog.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || link.origin !== location.origin || !isPlainClick(event) || link.target) return;
    event.preventDefault();
    if (link.pathname === location.pathname) {
      overlay.close();
      scrollTo(0, 0);
    } else {
      overlay.navigate(link.href);
    }
  });

  // The sidebar takes over on wide screens.
  matchMedia('(min-width: 1024px)').addEventListener('change', (query) => {
    if (query.matches && dialog.open) overlay.close();
  });
}

export {};
