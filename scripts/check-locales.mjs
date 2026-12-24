// Check that no translation is missing: npm run check-locales
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const REFERENCE = 'en';

/** Returns every problem of the UI dictionaries and the app text files under `root`. */
export function checkLocales(root) {
  const problems = [];
  const i18n = join(root, 'src', 'i18n');
  const locales = readdirSync(i18n)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length))
    .sort();

  const dictionaries = new Map();
  for (const locale of locales) {
    try {
      dictionaries.set(locale, JSON.parse(readFileSync(join(i18n, `${locale}.json`), 'utf8')));
    } catch (error) {
      problems.push(`src/i18n/${locale}.json: cannot be read: ${error.message}`);
    }
  }

  for (const locale of locales) {
    if (!existsSync(join(i18n, 'flags', `${locale}.svg`))) problems.push(`src/i18n/flags/${locale}.svg: file is missing`);
  }

  const reference = dictionaries.get(REFERENCE);
  if (!reference && !locales.includes(REFERENCE)) problems.push(`src/i18n/${REFERENCE}.json: file is missing`);
  if (reference) {
    for (const [locale, dictionary] of dictionaries) {
      const file = `src/i18n/${locale}.json`;
      for (const key of Object.keys(reference)) {
        if (!Object.hasOwn(dictionary, key)) problems.push(`${file}: missing key "${key}"`);
      }
      for (const [key, value] of Object.entries(dictionary)) {
        if (!Object.hasOwn(reference, key)) problems.push(`${file}: extra key "${key}"`);
        if (typeof value !== 'string' || value.trim() === '') problems.push(`${file}: empty key "${key}"`);
      }
    }
  }

  const projects = join(root, 'src', 'content', 'projects');
  for (const entry of readdirSync(projects, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const locale of locales) {
      if (!existsSync(join(projects, entry.name, `${locale}.md`))) {
        problems.push(`${entry.name} / ${locale}.md: file is missing`);
      }
    }
  }

  return problems;
}

if (import.meta.main) {
  const problems = checkLocales(resolve(import.meta.dirname, '..'));
  if (problems.length > 0) {
    console.error(`check-locales found ${problems.length} problem(s):\n${problems.join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log('check-locales: OK');
  }
}
