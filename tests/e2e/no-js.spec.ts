import { expect, test } from '@playwright/test';
import { allPaths, expectNoOverflow } from './pages';

test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, locale: 'hu-HU' });

test('everything is reachable and script-only controls are hidden', async ({ page }) => {
  for (const path of allPaths) {
    await page.goto(path);
    await expectNoOverflow(page, path);
    for (const control of await page.locator('.js-only').all()) await expect(control).toBeHidden();
  }
});

test('the Menu button leads to the footer with the pages', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-menu-open]').click();
  await expect(page).toHaveURL(/#site-footer$/);
  const footer = page.locator('footer');
  await expect(footer).toBeInViewport();
  for (const href of ['/', '/about/', 'https://github.com/raam989', 'https://ko-fi.com/twosix989']) {
    await expect(footer.locator(`a[href="${href}"]`).first()).toBeVisible();
  }
  // No redirect without scripts; the language links in the top bar still work.
  await page.locator('header.bar a[hreflang="hu"]').click();
  await expect(page).toHaveURL(/\/hu\/$/);
});

test('texts, links and large images of an app are there', async ({ page }) => {
  await page.goto('/apps/rust-view/');
  await expect(page.locator('pre')).toContainText('xattr');
  await expect(page.locator('figure img')).toHaveCount(3);
  const href = await page.locator('a[data-shot]').first().getAttribute('href');
  expect((await page.request.get(href!)).ok()).toBe(true);
});
