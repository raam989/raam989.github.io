import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allPaths, clippedInCards, expectNoOverflow, smallTargets, viewports, watch } from './pages';

for (const viewport of viewports) {
  test(`pages fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const problems = watch(page);
    for (const path of allPaths) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expectNoOverflow(page, path);
      expect(await smallTargets(page), path).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('no horizontal scrolling with 200% text on a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of allPaths) {
    await page.goto(path);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await expectNoOverflow(page, path);
    expect(await clippedInCards(page), path).toEqual([]);
    const menu = page.locator('[data-menu-open]');
    if ((await menu.count()) > 0) {
      await menu.click();
      const extra = await page.locator('dialog[data-menu]').evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth);
      expect(extra, `menu on ${path}`).toBeLessThanOrEqual(0);
    }
  }
});

test('open menu and viewer have large enough targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/apps/rust-view/');
  await page.locator('[data-menu-open]').click();
  expect(await smallTargets(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.locator('a[data-shot]').first().click();
  expect(await smallTargets(page)).toEqual([]);
});

for (const viewport of viewports) {
  test(`the top bar controls stay on screen after scrolling at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/apps/rust-view/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    const bar = page.locator('header.bar');
    const controls = [bar.getByRole('link', { name: 'Magyar' }), bar.getByRole('link', { name: 'English' }), bar.getByRole('switch')];
    if (viewport.width < 1024) controls.push(bar.getByRole('link', { name: 'Menu' }));
    for (const control of controls) await expect(control).toBeInViewport({ ratio: 1 });
    // One row, and nothing covers the controls.
    expect((await bar.boundingBox())!.height).toBeLessThanOrEqual(58);
    for (const control of controls) await control.click({ trial: true });
  });
}

test('the installation link does not hide its target under the top bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/apps/rust-view/');
  await page.locator('a[href="#install"]').click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.querySelector('#install')!.getBoundingClientRect().top -
          document.querySelector('header.bar')!.getBoundingClientRect().bottom,
      ),
    )
    .toBeGreaterThanOrEqual(0);
});

test('with few apps and no game there is no filter and no category page', async ({ page }) => {
  const projects = join(import.meta.dirname, '../../src/content/projects');
  const published = readdirSync(projects)
    .filter((id) => id !== '_template' && existsSync(join(projects, id, 'project.yaml')))
    .map((id) => readFileSync(join(projects, id, 'project.yaml'), 'utf8'))
    .filter((yaml) => !/^draft\s*:\s*true\b/im.test(yaml));
  test.skip(published.length >= 6 || published.some((yaml) => /^kind\s*:\s*game\b/m.test(yaml)), 'there are categories');
  await page.goto('/');
  await expect(page.locator('main nav.filter')).toHaveCount(0);
  const response = await page.goto('/games/');
  expect(response!.status()).toBe(404);
});

test('the cards show the available systems, and the planned ones in grey', async ({ page }) => {
  await page.goto('/');
  const systems = (id: string) => page.locator('main article').filter({ has: page.locator(`a[href="/apps/${id}/"]`) }).locator('li');
  await expect(systems('rust-view')).toHaveCount(3);
  await expect(systems('rust-view').filter({ hasText: 'Mac' })).not.toHaveClass(/planned/);
  await expect(systems('rust-view').filter({ hasText: 'Windows' })).toHaveClass(/planned/);
  for (const item of await systems('rust-view').all()) await expect(item.locator('svg')).toBeVisible();
  await expect(systems('wall-roamer')).toHaveText([/Android/]);
  await expect(systems('wall-roamer')).not.toHaveClass(/planned/);
});

test('the banner has the same size and place on every app page', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = [];
    for (const id of ['vid-ripper', 'rust-view', 'wall-roamer']) {
      await page.goto(`/apps/${id}/`);
      boxes.push(await page.locator('main img.banner').boundingBox());
    }
    expect(boxes[0]).not.toBeNull();
    expect(boxes[1], `${viewport.width}px`).toEqual(boxes[0]);
    expect(boxes[2], `${viewport.width}px`).toEqual(boxes[0]);
  }
});
