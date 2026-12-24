import { expect, test } from '@playwright/test';
import { allPaths, expectNoOverflow, smallTargets, viewports, watch } from './pages';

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
