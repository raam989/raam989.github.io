import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { clippedInCards, expectNoOverflow, smallTargets, viewports, watch } from './pages';

const content = join(import.meta.dirname, '../../.many/src/content/projects');
const apps = existsSync(content)
  ? readdirSync(content)
      .filter((id) => id !== '_template')
      .map((id) => {
        const yaml = readFileSync(join(content, id, 'project.yaml'), 'utf8');
        const kind = /"?kind"?\s*:\s*"?(desktop|mobile|web|game)/.exec(yaml)![1];
        return { id, kind, path: `/${kind === 'game' ? 'games' : 'apps'}/${id}/` };
      })
  : [];
const categories = [
  { kind: 'desktop', path: '/desktop/', name: 'Desktop apps' },
  { kind: 'web', path: '/web/', name: 'Web apps' },
  { kind: 'game', path: '/games/', name: 'Games' },
];
const listPaths = ['/', ...categories.map((category) => category.path)];
const paths = [...listPaths, ...apps.filter((app) => app.id.startsWith('sample-')).map((app) => app.path)];
const allPaths = [...paths, ...paths.map((path) => `/hu${path}`)];

const filter = (page: Page) => page.locator('main nav.filter');
const detailLinks = (page: Page) =>
  page
    .locator('main article a[href^="/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!).sort());

for (const viewport of viewports) {
  test(`pages of the long list fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(viewport);
    const problems = watch(page);
    for (const path of allPaths) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expectNoOverflow(page, path);
      expect(await smallTargets(page), path).toEqual([]);
      expect(await clippedInCards(page), path).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('no horizontal scrolling with 200% text on a 320px screen, also in the menu', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of allPaths) {
    await page.goto(path);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await expectNoOverflow(page, path);
    expect(await clippedInCards(page), path).toEqual([]);
    await page.locator('[data-menu-open]').click();
    const extra = await page.locator('dialog[data-menu]').evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth);
    expect(extra, `menu on ${path}`).toBeLessThanOrEqual(0);
  }
});

test('the home page lists 12 apps and each category only its own', async ({ page }) => {
  expect(apps).toHaveLength(12);
  await page.goto('/');
  await expect(page.locator('main article')).toHaveCount(12);
  expect(await detailLinks(page)).toEqual(apps.map((app) => app.path).sort());

  for (const category of categories) {
    await page.goto(category.path);
    await expect(page.locator('h1')).toHaveText(category.name);
    await expect(page).toHaveTitle(`${category.name} · 2six`);
    const own = apps.filter((app) => app.kind === category.kind).map((app) => app.path);
    expect(own.length).toBeGreaterThan(0);
    expect(await detailLinks(page)).toEqual(own.sort());
  }
});

test('the filter marks the current page', async ({ page }) => {
  for (const prefix of ['', '/hu']) {
    for (const path of listPaths) {
      await page.goto(prefix + path);
      await expect(filter(page).locator('a')).toHaveCount(4);
      await expect(filter(page).locator('a[aria-current]')).toHaveCount(1);
      await expect(filter(page).locator('a[aria-current="page"]')).toHaveAttribute('href', prefix + path);
    }
  }
});

test('the menu shows the categories and no individual apps', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/web/');
  await page.locator('[data-menu-open]').click();
  const links = page.locator('dialog[data-menu] .pages a');
  await expect(links).toHaveText(['Library', ...categories.map((category) => category.name), 'About']);
  await expect(page.locator('dialog[data-menu] .pages a[aria-current="page"]')).toHaveText('Web apps');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the filter and the footer lead to the categories', async ({ page }) => {
    await page.goto('/');
    await filter(page).getByRole('link', { name: 'Games' }).click();
    await expect(page).toHaveURL(/\/games\/$/);
    await filter(page).getByRole('link', { name: 'All' }).click();
    await expect(page.locator('main article')).toHaveCount(12);
    for (const category of categories) await expect(page.locator(`footer a[href="${category.path}"]`)).toBeVisible();
  });
});

test('the main button follows the kind of the app', async ({ page }) => {
  const primary = page.locator('main .actions a.btn.primary');
  for (const [path, label] of [
    ['/apps/sample-web/', 'Open'],
    ['/games/sample-game/', 'itch.io'],
    ['/games/sample-steam/', 'Steam'],
  ]) {
    await page.goto(path);
    await expect(primary).toHaveText([label]);
  }
  await page.goto('/apps/sample-soon/');
  await expect(page.locator('h1')).toHaveText('Sample Soon');
  await expect(page.locator('main .btn.primary')).toHaveCount(0);
});

test('empty sections are not rendered', async ({ page }) => {
  for (const path of allPaths) {
    await page.goto(path);
    const empty = await page
      .locator('main section')
      .evaluateAll((sections) =>
        sections.filter((section) => !section.querySelector('li, dd, img, h3, p')).map((section) => section.textContent),
      );
    expect(empty, path).toEqual([]);
  }
  // No screenshot, feature, installation step or note: only the facts remain.
  await page.goto('/apps/sample-bare/');
  await expect(page.locator('main h2')).toHaveText(['Details']);
});
