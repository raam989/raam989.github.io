/** Remembers the language picked by the visitor; AutoLanguage.astro follows it. */
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('[data-lang-link]');
  if (!link) return;
  try {
    localStorage.setItem('lang', link.hreflang);
  } catch {
    // Private mode: the referrer check still keeps the visitor on the chosen language.
  }
});

export {};
