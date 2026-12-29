import { expect, type Page } from '@playwright/test';

export const paths = ['/', '/about/', '/apps/vid-ripper/', '/apps/rust-view/', '/apps/oxide-commander/'];
export const allPaths = [...paths, ...paths.map((path) => `/hu${path}`), '/404.html'];

export const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

/** Collects console errors, failed requests and requests to other hosts. */
export function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText;
    // Chromium may drop one srcset size for another. A missing image still shows up below as a 404.
    if (request.resourceType() === 'image' && reason === 'net::ERR_ABORTED') return;
    problems.push(`failed: ${request.url()} ${reason}`);
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') problems.push(`external: ${url.href}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
  });
  return problems;
}

export async function expectNoOverflow(page: Page, where: string): Promise<void> {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `horizontal overflow on ${where}`).toBeLessThanOrEqual(0);
}

/** Visible links and buttons smaller than 44x44 px. */
export function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a[href], button')]
      .filter((element) => !element.classList.contains('skip') && element.checkVisibility())
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 43.5 || box.height < 43.5)
      .map(({ element, box }) => `${element.outerHTML.slice(0, 90)} ${box.width}x${box.height}`),
  );
}

/** Texts and buttons of the app cards that stick out of their card, which would cut them off. */
export function clippedInCards(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('main article .body')].flatMap((card) =>
      [...card.querySelectorAll('.text *')]
        .filter((element) => element.getBoundingClientRect().right > card.getBoundingClientRect().right + 0.5)
        .map((element) => `${element.tagName} ${element.textContent!.trim().slice(0, 60)}`),
    ),
  );
}
