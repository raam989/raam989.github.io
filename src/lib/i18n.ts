import en from '../i18n/en.json';

export type Key = keyof typeof en;
type Dictionary = Partial<Record<Key, string>>;

export const defaultLocale = 'en';

const files = import.meta.glob<Dictionary>('../i18n/*.json', { eager: true, import: 'default' });

const dictionaries = new Map(
  Object.entries(files).map(([path, dictionary]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), dictionary]),
);

const flags = import.meta.glob<string>('../i18n/flags/*.svg', { eager: true, query: '?raw', import: 'default' });

/** SVG source of the flag of a locale. */
export function flagOf(lang: string): string {
  return flags[`../i18n/flags/${lang}.svg`] ?? '';
}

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

/** Locales served under their own prefix, as route parameters. */
export function localePaths() {
  return locales.filter((lang) => lang !== defaultLocale).map((lang) => ({ params: { lang } }));
}

/** Names of languages given by code, written in the language of the page. */
export function languageNames(lang: string, codes: string[]): string {
  const names = new Intl.DisplayNames([lang], { type: 'language' });
  return codes.map((code) => names.of(code) ?? code).join(', ');
}

/** A number with its digits grouped, e.g. "1,234". */
export function groupedNumber(lang: string, value: number): string {
  return new Intl.NumberFormat(lang, { useGrouping: 'always' }).format(value);
}

/** A date with the name of the month. The time zone is fixed, so every build gives the same day. */
export function longDate(lang: string, date: string): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'Europe/Budapest' }).format(new Date(date));
}

/** Language with its most likely country, the form that link previews use, e.g. "en_US". */
export function regionOf(lang: string): string {
  const { language, region } = new Intl.Locale(lang).maximize();
  return `${language}_${region}`;
}
