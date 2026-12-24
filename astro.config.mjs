// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const defaultLocale = 'en';
const locales = ['en', 'hu'];

export default defineConfig({
  site: 'https://raam989.github.io',
  output: 'static',
  build: { format: 'directory' },
  trailingSlash: 'always',
  i18n: {
    defaultLocale,
    locales,
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale,
        locales: Object.fromEntries(locales.map((locale) => [locale, locale])),
      },
    }),
  ],
});
