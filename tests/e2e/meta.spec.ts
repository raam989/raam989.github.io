import { expect, test, type Page } from '@playwright/test';
import { paths } from './pages';

test.use({ javaScriptEnabled: false });

const site = 'https://raam989.github.io';
const pages = paths.flatMap((path) => [
  { path, lang: 'en', base: path },
  { path: `/hu${path}`, lang: 'hu', base: path },
]);
const appId = (base: string) => base.match(/^\/apps\/([^/]+)\/$/)?.[1];
const ogLocales: Record<string, string> = { en: 'en_US', hu: 'hu_HU' };

/** The content of every meta tag with this name or property. */
const metas = (page: Page, key: string) =>
  page
    .locator(`meta[name="${key}"], meta[property="${key}"]`)
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('content') ?? ''));

async function meta(page: Page, key: string, where: string): Promise<string> {
  const values = await metas(page, key);
  expect(values, `${key} on ${where}`).toHaveLength(1);
  return values[0];
}

const hrefs = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));

/** Pixel size read from the header of a PNG or JPEG file. */
function imageSize(data: Buffer): { width: number; height: number } | undefined {
  if (data.toString('latin1', 1, 4) === 'PNG') return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  if (data.readUInt16BE(0) !== 0xffd8) return undefined;
  for (let at = 2; at + 9 < data.length; at += 2 + data.readUInt16BE(at + 2)) {
    const marker = data[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
    }
  }
  return undefined;
}

test('every page has its title, addresses and sharing data', async ({ page }) => {
  const titles = new Map<string, string>();
  for (const { path, lang, base } of pages) {
    await page.goto(path);
    const title = await page.title();
    expect(title.trim(), `title of ${path}`).not.toBe('');
    expect(titles.get(title), `title of ${path} is already used`).toBeUndefined();
    titles.set(title, path);
    const description = await meta(page, 'description', path);
    expect(description.trim(), `description of ${path}`).not.toBe('');
    await expect(page.locator('h1'), path).toHaveCount(1);

    const canonical = site + path;
    expect(await hrefs(page, 'link[rel="canonical"]'), path).toEqual([canonical]);
    for (const [hreflang, address] of [['en', base], ['hu', `/hu${base}`], ['x-default', base]]) {
      expect(await hrefs(page, `link[rel="alternate"][hreflang="${hreflang}"]`), `${hreflang} on ${path}`).toEqual([
        site + address,
      ]);
    }

    const expected = {
      'og:title': title,
      'og:description': description,
      'og:url': canonical,
      'og:type': 'website',
      'og:locale': ogLocales[lang],
      'og:locale:alternate': ogLocales[lang === 'en' ? 'hu' : 'en'],
      'og:image': `${site}${appId(base) ? `/og/${appId(base)}.jpg` : '/og.png'}`,
      'og:image:width': '1200',
      'og:image:height': '630',
      'twitter:card': 'summary_large_image',
    };
    for (const [key, value] of Object.entries(expected)) expect(await meta(page, key, path), `${key} on ${path}`).toBe(value);
    expect((await meta(page, 'og:site_name', path)).trim(), `og:site_name on ${path}`).not.toBe('');
  }
});

test('the sharing images exist, are small and have the right size', async ({ page }) => {
  const images = new Set<string>();
  for (const { path } of pages) {
    await page.goto(path);
    images.add(await meta(page, 'og:image', path));
  }
  for (const image of images) {
    const response = await page.request.get(new URL(image).pathname);
    expect(response.status(), image).toBe(200);
    expect(response.headers()['content-type'], image).toMatch(/^image\//);
    const data = await response.body();
    expect(data.length, `bytes of ${image}`).toBeLessThan(300 * 1024);
    expect(imageSize(data), image).toEqual({ width: 1200, height: 630 });
  }
});

test('app pages describe the app as structured data', async ({ page }) => {
  const releases = await (await page.request.get('/data/releases.json')).json();
  const repos: Record<string, string> = { 'vid-ripper': 'Vid-Ripper', 'rust-view': 'rust-view' };
  for (const { path, base } of pages) {
    await page.goto(path);
    const scripts = page.locator('script[type="application/ld+json"]');
    const id = appId(base);
    if (!id) {
      await expect(scripts, path).toHaveCount(0);
      continue;
    }
    await expect(scripts, path).toHaveCount(1);
    const data = JSON.parse((await scripts.textContent())!);
    expect(data['@type'], path).toBe('SoftwareApplication');
    expect(data.name, path).toBeTruthy();
    expect(data.url, path).toBe(site + path);
    expect(data.description?.trim(), path).toBeTruthy();
    expect(Array.isArray(data.inLanguage), `inLanguage on ${path}`).toBe(true);
    expect(data.image, path).toMatch(/^https:\/\//);
    expect(data.aggregateRating, path).toBeUndefined();
    if (id in repos) {
      expect(data.offers?.price, path).toBe('0');
      expect(data.downloadUrl, path).toBe(`https://github.com/raam989/${repos[id]}/releases/latest`);
    } else {
      expect(data.offers, path).toBeUndefined();
      expect(data.downloadUrl, path).toBeUndefined();
    }
    const version = releases[id]?.version;
    if (version) expect(data.softwareVersion, path).toBe(version);
  }
});

test('the 404 page stays out of search results', async ({ page }) => {
  await page.goto('/404.html');
  expect(await meta(page, 'robots', '404')).toContain('noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test('the sitemap lists every page and robots.txt names it', async ({ request }) => {
  const read = async (path: string) => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    return response.text();
  };
  const locations = (xml: string) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);

  expect(locations(await read('/sitemap-index.xml'))).toContain(`${site}/sitemap-0.xml`);
  const listed = locations(await read('/sitemap-0.xml'));
  for (const { path } of pages) expect(listed).toContain(site + path);
  expect(listed.filter((address) => /404|\/data\/|demo-/.test(address))).toEqual([]);
  expect(await read('/robots.txt')).toContain(`Sitemap: ${site}/sitemap-index.xml`);
});
