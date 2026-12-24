/** Dark/light switch. Until it is pressed, the system preference is followed. */
const button = document.querySelector<HTMLButtonElement>('button[role="switch"].mode');
const system = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;

const isDark = () => (root.dataset.mode ? root.dataset.mode === 'dark' : system.matches);
const sync = () => button?.setAttribute('aria-checked', String(isDark()));

button?.addEventListener('click', () => {
  const mode = isDark() ? 'light' : 'dark';
  root.dataset.mode = mode;
  try {
    localStorage.setItem('mode', mode);
  } catch {
    // Private mode: the choice lasts until the page is left.
  }
  sync();
});

system.addEventListener('change', sync);
addEventListener('pageshow', sync);
sync();

export {};
