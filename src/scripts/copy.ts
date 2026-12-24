/** Copy buttons of the command boxes. */
document.addEventListener('click', async (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-copy]');
  if (!button) return;
  const box = button.parentElement!;
  const code = box.querySelector('code')!;
  const status = box.querySelector<HTMLElement>('[aria-live]')!;
  try {
    await navigator.clipboard.writeText(code.textContent!);
  } catch {
    // Without clipboard access, select the text so it can be copied by hand.
    getSelection()?.selectAllChildren(code);
    return;
  }
  button.textContent = status.textContent = button.dataset.copied!;
  setTimeout(() => {
    button.textContent = button.dataset.copy!;
    status.textContent = '';
  }, 2000);
});

export {};
