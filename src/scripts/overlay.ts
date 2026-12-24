/**
 * A modal <dialog> that also closes with the browser's Back button.
 * One history entry is pushed on opening; closing in any other way removes it again.
 */

export interface Overlay {
  open(opener: HTMLElement): void;
  close(): void;
  /** Leaves for another page without keeping the entry of the dialog in history. */
  navigate(url: string): void;
}

export function createOverlay(dialog: HTMLDialogElement, name: string): Overlay {
  let opener: HTMLElement | null = null;
  let leaving = false;
  let goingBack = false;
  let pressedOutside = false;
  const hasEntry = () => history.state?.overlay === name;

  const removeEntry = () => {
    if (goingBack || !hasEntry()) return;
    goingBack = true;
    history.back();
  };

  const show = () => {
    if (dialog.open) return;
    if (!hasEntry()) history.pushState({ ...history.state, overlay: name }, '');
    dialog.showModal();
    dialog.dispatchEvent(new Event('overlay:open'));
  };

  dialog.addEventListener('close', () => {
    if (leaving) return;
    removeEntry();
    opener?.focus({ preventScroll: true });
  });

  // A click on the backdrop targets the dialog element itself.
  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = event.target === dialog;
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && pressedOutside) dialog.close();
  });

  addEventListener('popstate', () => {
    goingBack = false;
    if (dialog.open && !hasEntry()) dialog.close();
    // Forward button: there is nothing to reopen.
    else if (!dialog.open) removeEntry();
  });

  // Stale entries: after a reload, or a page restored from the back/forward cache.
  addEventListener('pageshow', () => {
    leaving = false;
    goingBack = false;
    if (dialog.open && !hasEntry()) dialog.close();
    else if (!dialog.open) removeEntry();
  });

  return {
    open(from) {
      opener = from;
      if (goingBack) addEventListener('popstate', show, { once: true });
      else show();
    },
    close: () => dialog.close(),
    navigate(url) {
      leaving = true;
      const replace = hasEntry();
      dialog.close();
      if (replace) location.replace(url);
      else location.assign(url);
    },
  };
}

/** True for a plain left click, which scripts may handle instead of the browser. */
export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
