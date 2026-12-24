import { expect, test, type Page } from '@playwright/test';
import { watch } from './pages';

test.use({ viewport: { width: 390, height: 844 } });

const menu = (page: Page) => page.locator('dialog[data-menu]');
const opener = (page: Page) => page.locator('[data-menu-open]');
const overlay = (page: Page) => page.evaluate(() => history.state?.overlay ?? null);

async function openFromHome(page: Page) {
  // An earlier entry, so that "Back" has somewhere to go after the menu is closed.
  await page.goto('/about/');
  await page.goto('/');
  await opener(page).click();
  await expect(menu(page)).toBeVisible();
  expect(await overlay(page)).toBe('menu');
}

const ways: Record<string, (page: Page) => Promise<unknown>> = {
  Escape: (page) => page.keyboard.press('Escape'),
  'the backdrop': (page) => page.mouse.click(200, 830),
  'the Close button': (page) => menu(page).locator('[data-close]').click(),
  'the Back button': (page) => page.goBack(),
};

for (const [name, close] of Object.entries(ways)) {
  test(`the menu closes with ${name}, leaves no history entry and returns focus`, async ({ page }) => {
    const problems = watch(page);
    await openFromHome(page);
    await close(page);
    await expect(menu(page)).toBeHidden();
    await expect.poll(() => overlay(page)).toBe(null);
    await expect(opener(page)).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/\/about\/$/);
    expect(problems).toEqual([]);
  });
}

test('the menu opens again after closing', async ({ page }) => {
  await openFromHome(page);
  for (let round = 0; round < 3; round++) {
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await opener(page).click();
    await expect(menu(page)).toBeVisible();
    expect(await overlay(page)).toBe('menu');
  }
});

test('following a menu link leaves no dead history entry', async ({ page }) => {
  await openFromHome(page);
  await menu(page).locator('a[href="/apps/rust-view/"]').click();
  await expect(page).toHaveURL(/rust-view/);
  await page.goBack();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await expect(menu(page)).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('the link of the current page only closes the menu', async ({ page }) => {
  await openFromHome(page);
  await menu(page).locator('.pages a[href="/"]').click();
  await expect(menu(page)).toBeHidden();
  await expect.poll(() => overlay(page)).toBe(null);
  await page.goBack();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('a reload with the menu open drops the stale entry', async ({ page }) => {
  await openFromHome(page);
  await page.reload();
  await expect.poll(() => overlay(page)).toBe(null);
  await expect(menu(page)).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('the page behind the menu does not scroll', async ({ page }) => {
  await openFromHome(page);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
});

test('the active page is marked', async ({ page }) => {
  await page.goto('/hu/apps/rust-view/');
  await opener(page).click();
  await expect(menu(page).locator('[aria-current="page"]')).toHaveText('Rust-View');
});
