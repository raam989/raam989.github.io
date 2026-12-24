import en from '../i18n/en.json';

export type Key = keyof typeof en;
type Dictionary = Partial<Record<Key, string>>;

export const defaultLocale = 'en';

const files = import.meta.glob<Dictionary>('../i18n/*.json', { eager: true, import: 'default' });

const dictionaries = new Map(
  Object.entries(files).map(([path, dictionary]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), dictionary]),
);

/** All locales that have a dictionary, default locale first. */
export const locales = [...dictionaries.keys()].sort(
  (a, b) => Number(b === defaultLocale) - Number(a === defaultLocale) || a.localeCompare(b),
);

/** Translated text, falling back to English when a key is missing. */
export function t(lang: string, key: Key): string {
  return dictionaries.get(lang)?.[key] ?? en[key];
}

/** Path of a page in the given language. `path` is the default-language path, e.g. "/". */
export function localePath(lang: string, path = '/'): string {
  return lang === defaultLocale ? path : `/${lang}${path}`;
}
