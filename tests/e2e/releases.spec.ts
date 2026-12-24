import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const releases: Record<string, { version?: string; date?: string; downloads?: number }> = JSON.parse(
  readFileSync(new URL('../../dist/data/releases.json', import.meta.url), 'utf8'),
);

const labelsOf = (lang: string): string[] => {
  const texts = JSON.parse(readFileSync(new URL(`../../src/i18n/${lang}.json`, import.meta.url), 'utf8'));
  return ['version', 'released', 'downloads'].map((key) => texts[`details.${key}`]);
};

for (const [prefix, labels] of Object.entries({ '': labelsOf('en'), '/hu': labelsOf('hu') })) {
  test(`the details show the release data on ${prefix || '/'}`, async ({ page }) => {
    for (const id of ['vid-ripper', 'rust-view', 'oxide-commander']) {
      await page.goto(`${prefix}/apps/${id}/`);
      const value = (label: string) => page.locator('dl > div', { has: page.getByText(label, { exact: true }) }).locator('dd');
      const { version, date, downloads } = releases[id] ?? {};
      for (const [label, data] of [[labels[0], version], [labels[1], date], [labels[2], downloads]] as const) {
        await expect(value(label), `${id}: ${label}`).toHaveCount(data === undefined ? 0 : 1);
      }
      if (version) await expect(value(labels[0])).toHaveText(version);
      if (downloads !== undefined) expect((await value(labels[2]).innerText()).replace(/\D/g, '')).toBe(String(downloads));
    }
  });
}
