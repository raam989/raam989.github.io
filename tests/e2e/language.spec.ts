import { expect, test, type Page } from '@playwright/test';
import { watch } from './pages';

const path = (page: Page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const link = (page: Page, name: 'Magyar' | 'English') => page.locator('header.bar').getByRole('link', { name });

test.describe('Hungarian browser', () => {
  test.use({ locale: 'hu-HU' });

  test('lands on the Hungarian home page', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => path(page)).toBe('/hu/');
    await expect(link(page, 'Magyar')).toHaveAttribute('aria-current', 'true');
  });

  test('keeps search and hash, and leaves no English entry behind', async ({ page }) => {
    await page.goto('/hu/about/');
    await page.goto('/apps/rust-view/?x=1#install');
    await expect.poll(() => path(page)).toBe('/hu/apps/rust-view/?x=1#install');
    await page.goBack();
    await expect.poll(() => path(page)).toBe('/hu/about/');
  });

  test('stays on English after choosing it', async ({ page, context }) => {
    await page.goto('/');
    await expect.poll(() => path(page)).toBe('/hu/');
    await link(page, 'English').click();
    await expect.poll(() => path(page)).toBe('/');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // A new visit, without a referrer.
    const next = await context.newPage();
    await next.goto('/');
    await expect(next.locator('html')).toHaveAttribute('lang', 'en');
    expect(path(next)).toBe('/');
  });

  test('the 404 page does not redirect', async ({ page }) => {
    await page.goto('/404.html');
    await expect(page.locator('h1')).toHaveText('404');
    expect(path(page)).toBe('/404.html');
  });

  test('does not loop when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    const visited: string[] = [];
    page.on('framenavigated', (frame) => visited.push(new URL(frame.url()).pathname));
    const problems = watch(page);
    await page.goto('/');
    await expect.poll(() => path(page)).toBe('/hu/');
    await link(page, 'English').click();
    await expect.poll(() => path(page)).toBe('/');
    await page.waitForLoadState('networkidle');
    expect(path(page)).toBe('/');
    expect(visited.filter((entry) => entry === '/hu/')).toHaveLength(1);
    expect(problems.filter((problem) => problem.startsWith('error'))).toEqual([]);
  });
});

test.describe('other browsers', () => {
  test('a German browser stays on English', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ locale: 'de-DE', baseURL });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(path(page)).toBe('/');
    await page.close();
  });

  test('an English browser is not moved away from the Hungarian page', async ({ page }) => {
    await page.goto('/hu/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
    expect(path(page)).toBe('/hu/');
  });

  test('a saved choice wins over the browser language', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lang', 'hu'));
    await page.goto('/about/');
    await expect.poll(() => path(page)).toBe('/hu/about/');
  });

  test('the switch shows HU then ENG, each with a flag', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('header.bar [data-lang-link]');
    await expect(links).toHaveText(['HU', 'ENG']);
    await expect(links.locator('svg')).toHaveCount(2);
  });
});
