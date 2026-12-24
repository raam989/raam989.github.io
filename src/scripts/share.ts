/** "Send link to my computer": the system share sheet, else the clipboard. */
const button = document.querySelector<HTMLButtonElement>('[data-share]');
const feedback = document.querySelector<HTMLElement>('[data-share-status]');

async function copy(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    feedback!.textContent = button!.dataset.copied!;
  } catch {
    // Neither way works: show the address, so it can be copied by hand.
    feedback!.textContent = url;
  }
}

button?.addEventListener('click', async () => {
  const { url, title } = button.dataset;
  feedback!.textContent = '';
  if (!navigator.share) return copy(url!);
  try {
    await navigator.share({ title, url });
  } catch (error) {
    // Closing the share sheet is not an error.
    if ((error as DOMException).name !== 'AbortError') await copy(url!);
  }
});

export {};
