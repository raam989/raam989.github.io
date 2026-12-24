import { expect, test, type Page } from '@playwright/test';
import { watch } from './pages';

/** Replaces the clipboard, which browsers guard differently, and optionally the share sheet. */
async function fake(page: Page, share: 'none' | 'ok' | 'cancel') {
  await page.addInitScript((share) => {
    const log: unknown[] = ((window as any).log = []);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void log.push(text) },
    });
    Object.defineProperty(navigator, 'share', {
      value:
        share === 'none'
          ? undefined
          : async (data: unknown) => {
              if (share === 'cancel') throw new DOMException('cancelled', 'AbortError');
              log.push(data);
            },
    });
  }, share);
}
const log = (page: Page) => page.evaluate(() => (window as any).log);
const address = 'https://raam989.github.io/apps/rust-view/';

test('the command is copied and the button says so', async ({ page }) => {
  await fake(page, 'none');
  await page.goto('/apps/rust-view/');
  const button = page.locator('button[data-copy]');
  await button.click();
  await expect(button).toHaveText('Copied');
  await expect(page.locator('.command [aria-live]')).toHaveText('Copied');
  expect(await log(page)).toEqual(['xattr -cr /Applications/Rust-View.app']);
  await expect(button).toHaveText('Copy', { timeout: 4000 });
});

test('without clipboard access the command gets selected', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } });
  });
  await page.goto('/apps/rust-view/');
  await page.locator('button[data-copy]').click();
  await expect.poll(() => page.evaluate(() => getSelection()!.toString())).toBe('xattr -cr /Applications/Rust-View.app');
});

test('a device with a mouse has no share button', async ({ page }) => {
  await page.goto('/apps/rust-view/');
  await expect(page.locator('[data-share]')).toBeHidden();
});

test.describe('touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('sharing is the first and main button', async ({ page }) => {
    await fake(page, 'ok');
    await page.goto('/apps/rust-view/');
    const share = page.locator('[data-share]');
    const download = page.getByRole('link', { name: 'Download', exact: true });
    await expect(share).toBeVisible();
    const fill = (element: Element) => getComputedStyle(element).backgroundColor;
    expect(await share.evaluate(fill)).not.toBe(await download.evaluate(fill));
    await share.tap();
    expect(await log(page)).toEqual([{ title: 'Rust-View', url: address }]);
    await expect(page.locator('[data-share-status]')).toBeEmpty();
  });

  test('cancelling the share sheet is silent', async ({ page }) => {
    const problems = watch(page);
    await fake(page, 'cancel');
    await page.goto('/apps/rust-view/');
    await page.locator('[data-share]').tap();
    await expect(page.locator('[data-share-status]')).toBeEmpty();
    expect(await log(page)).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('without a share sheet the link is copied', async ({ page }) => {
    await fake(page, 'none');
    await page.goto('/apps/rust-view/');
    await page.locator('[data-share]').tap();
    await expect(page.locator('[data-share-status]')).toHaveText('Link copied');
    expect(await log(page)).toEqual([address]);
  });

  test('an app that is not released has no share button', async ({ page }) => {
    await page.goto('/apps/oxide-commander/');
    await expect(page.locator('[data-share]')).toHaveCount(0);
  });
});

test.describe('image viewer', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  const viewer = (page: Page) => page.locator('[data-gallery] dialog');
  const counter = (page: Page) => page.locator('[data-counter]');

  test('keys, buttons and swiping move between images', async ({ page }) => {
    const problems = watch(page);
    await page.goto('/apps/rust-view/', { waitUntil: 'networkidle' });
    const large = await page.locator('a[data-shot]').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    await expect(viewer(page).locator('img')).toHaveCount(0);

    await page.locator('a[data-shot]').nth(1).click();
    await expect(viewer(page)).toBeVisible();
    await expect(counter(page)).toHaveText('2 / 3');
    await expect(viewer(page).locator('img')).toHaveCount(3);
    await page.keyboard.press('ArrowRight');
    await expect(counter(page)).toHaveText('3 / 3');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(counter(page)).toHaveText('1 / 3');
    await viewer(page).locator('[data-next]').click();
    await expect(counter(page)).toHaveText('2 / 3');
    await expect(viewer(page).locator('[data-caption]')).toHaveText('Brightness, contrast, saturation');
    // What a swipe does.
    await viewer(page).locator('[data-track]').evaluate((track) => (track.scrollLeft = track.clientWidth * 2));
    await expect(counter(page)).toHaveText('3 / 3');
    expect(large.length).toBe(3);
    expect(problems).toEqual([]);
  });

  for (const [name, close] of Object.entries({
    Escape: (page: Page) => page.keyboard.press('Escape'),
    Back: (page: Page) => page.goBack(),
    'the Close button': (page: Page) => viewer(page).locator('[data-close]').click(),
    'a tap beside the picture': (page: Page) => page.mouse.click(10, 150),
  })) {
    test(`closes with ${name} and returns focus`, async ({ page }) => {
      await page.goto('/about/');
      await page.goto('/apps/rust-view/');
      const shot = page.locator('a[data-shot]').first();
      await shot.click();
      await expect(viewer(page)).toBeVisible();
      await close(page);
      await expect(viewer(page)).toBeHidden();
      await expect(shot).toBeFocused();
      await expect.poll(() => page.evaluate(() => history.state?.overlay ?? null)).toBe(null);
      await page.goBack();
      await expect(page).toHaveURL(/\/about\/$/);
    });
  }
});

test('the arrow buttons scroll the gallery', async ({ page }) => {
  await page.goto('/apps/rust-view/');
  const strip = page.locator('[data-strip]');
  const [back, forward] = [page.getByRole('button', { name: 'Previous image' }), page.getByRole('button', { name: 'Next image' })];
  await expect(back).toBeDisabled();
  await forward.click();
  await expect.poll(() => strip.evaluate((element) => element.scrollLeft)).toBeGreaterThan(100);
  await expect(back).toBeEnabled();
});

test('the Rustyard badge is served by this site and links to the listing', async ({ page }) => {
  const problems = watch(page);
  for (const prefix of ['', '/hu']) {
    await page.goto(`${prefix}/apps/rust-view/`);
    const link = page.locator('main a[href="https://rustyard.store/apps/rust-view/"]');
    await expect(link).toHaveAccessibleName(/Rustyard/);
    expect(await link.locator('img').evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(0);
  }
  await page.goto('/apps/vid-ripper/');
  await expect(page.locator('main a[href*="rustyard"]')).toHaveCount(0);
  expect(problems).toEqual([]);
});
