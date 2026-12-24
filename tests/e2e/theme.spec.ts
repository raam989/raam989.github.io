import { expect, test, type Page } from '@playwright/test';

const toggle = (page: Page) => page.getByRole('switch', { name: 'Dark mode' });
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const light = 'rgb(244, 244, 246)';
const dark = 'rgb(28, 28, 30)';

test('the system preference is followed until the switch is pressed', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  expect(await background(page)).toBe(light);
  await expect(toggle(page).locator('.sun')).toBeVisible();

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
  expect(await background(page)).toBe(dark);
  await expect(toggle(page).locator('.moon')).toBeVisible();

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  expect(await background(page)).toBe(light);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await background(page)).toBe(light);
});

test('the choice persists and is set before the first paint', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      (window as any).atFirstPaint = document.documentElement.dataset.mode ?? null;
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await page.evaluate(() => (window as any).atFirstPaint)).toBe(null);
  await toggle(page).click();
  await page.goto('/about/');
  expect(await page.evaluate(() => (window as any).atFirstPaint)).toBe('dark');
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
});

test('an invalid stored value is ignored', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mode', 'auto'));
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-mode');
});

/** Contrast ratio of the text of an element against the nearest painted background. */
function contrast(element: Element): number {
  const channels = (color: string) => color.match(/[\d.]+/g)!.map(Number);
  const luminance = (color: number[]) =>
    color
      .slice(0, 3)
      .map((value) => value / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
      .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  let node: Element | null = element;
  let background = 'rgb(255, 255, 255)';
  while (node) {
    const color = getComputedStyle(node).backgroundColor;
    if (channels(color)[3] !== 0) {
      background = color;
      break;
    }
    node = node.parentElement;
  }
  const [a, b] = [channels(getComputedStyle(element).color), channels(background)].map(luminance).sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

test('text colour pairs have at least 4.5:1 contrast in both modes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const failures: string[] = [];
  const pairs: [string, string[]][] = [
    [
      '/apps/rust-view/',
      [
        'h1', // text on the page
        '.head p.muted', // grey on the page
        '#install .muted', // grey on a panel
        '.install', // link on the page
        '.status', // ok colour
        '.row a.primary', // text of the main button
        '.side .pages a:not([aria-current])', // text on the sidebar
        '.side [aria-current="page"]', // accent text on the selected entry
        '.bar .seg a:not([aria-current])', // grey on the segmented track
        '.bar .seg [aria-current="true"]', // selected segment
        '.bar .mode', // icon of the mode switch
        'footer .links a', // link on the page
      ],
    ],
    ['/apps/oxide-commander/', ['.head .status']],
  ];
  for (const [path, selectors] of pairs) {
    await page.goto(path);
    for (const mode of ['light', 'dark']) {
      await page.evaluate((value) => (document.documentElement.dataset.mode = value), mode);
      for (const selector of selectors) {
        const ratio = await page.locator(selector).first().evaluate(contrast);
        if (ratio < 4.5) failures.push(`${mode} ${selector}: ${ratio.toFixed(2)}`);
      }
      // Hovered controls: text on the hover background, and the hovered main button.
      for (const selector of path.includes('rust') ? ['.row a.btn:not(.primary)', '.row a.primary'] : []) {
        await page.locator(selector).first().hover();
        const ratio = await page.locator(selector).first().evaluate(contrast);
        if (ratio < 4.5) failures.push(`${mode} hover ${selector}: ${ratio.toFixed(2)}`);
      }
      await page.mouse.move(0, 0);
    }
  }
  expect(failures).toEqual([]);
});
