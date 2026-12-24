import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOlder, loadReleases, matches, summarize } from '../src/lib/releases.ts';

const release = (tag_name, published_at, assets = {}, extra = {}) => ({
  tag_name,
  published_at,
  draft: false,
  prerelease: false,
  assets: Object.entries(assets).map(([name, download_count]) => ({ name, download_count })),
  ...extra,
});
const source = { id: 'app', repo: 'me/app', include: ['App-*.dmg'] };
const live = 'https://site.test/data/releases.json';

/** Runs loadReleases against a fake network. `answer` gets the address and the request number. */
async function load(answer, options = {}, sources = [source]) {
  const requests = [];
  const warnings = [];
  const result = loadReleases(sources, {
    apiUrl: 'https://api.test',
    fallbackUrl: live,
    strict: false,
    retryDelays: [0, 0],
    warn: (message) => warnings.push(message),
    fetch: async (url, init) => {
      requests.push({ url, headers: init.headers });
      return answer(url, requests.length);
    },
    ...options,
  });
  return { requests, warnings, result };
}
const down = () => {
  throw new TypeError('fetch failed');
};

test('patterns: only * is special and the whole name has to fit', () => {
  assert.ok(matches('App-*-Mac.dmg', 'App-1.0-Mac.dmg'));
  assert.ok(!matches('App-*-Mac.dmg', 'App-1.0-MacXdmg'));
  assert.ok(!matches('App-*-Mac.dmg', 'App-1.0-Mac.dmg.sha256'));
  assert.ok(!matches('App-*-Mac.dmg', 'install_mac.sh'));
  assert.ok(matches('a+b(*).zip', 'a+b(1).zip'));
});

test('versions are compared by number', () => {
  assert.ok(isOlder('1.9', '1.10'));
  assert.ok(isOlder('1.0', '1.0.1'));
  assert.ok(!isOlder('1.0', '1.0.0'));
  assert.ok(!isOlder('2.0', '1.9.9'));
});

test('the newest stable release gives the version, all published ones the downloads', () => {
  const info = summarize(
    [
      release('v2.0-beta', '2026-03-01T00:00:00Z', { 'App-2.dmg': 100 }, { prerelease: true }),
      release('v1.0', '2026-01-01T00:00:00Z', { 'App-1.0.dmg': 10, 'install.sh': 7 }),
      release('v1.1', '2026-02-01T00:00:00Z', { 'App-1.1.dmg': 1 }),
      release('v3', null, { 'App-3.dmg': 1000 }, { draft: true }),
    ],
    source.include,
  );
  assert.deepEqual(info, { version: '1.1', date: '2026-02-01T00:00:00Z', downloads: 111 });
});

test('a file that fits two patterns counts once', () => {
  const releases = [release('v1', '2026-01-01T00:00:00Z', { 'App-1.dmg': 3 })];
  assert.equal(summarize(releases, ['App-*', '*.dmg']).downloads, 3);
});

test('no patterns, no download count; no releases, no data', () => {
  assert.ok(!('downloads' in summarize([release('v1', '2026-01-01T00:00:00Z', { 'App-1.dmg': 3 })])));
  assert.deepEqual(summarize([], source.include), {});
});

test('reads every page and sends the token to the API', async () => {
  const page = (count) => Array.from({ length: count }, () => release('v1', '2026-01-01T00:00:00Z', { 'App-1.dmg': 1 }));
  const { requests, result } = await load((url) => Response.json(page(url.endsWith('&page=1') ? 100 : 5)), { token: 'abc' });
  assert.equal((await result).get('app').downloads, 105);
  assert.deepEqual(requests.map(({ headers }) => headers.authorization), ['Bearer abc', 'Bearer abc']);
});

test('a short outage is survived by asking again', async () => {
  const { requests, warnings, result } = await load((_url, count) =>
    count < 3 ? new Response('', { status: 502 }) : Response.json([release('v1', '2026-01-01T00:00:00Z', { 'App-1.dmg': 1 })]),
  );
  assert.equal((await result).get('app').version, '1');
  assert.equal(requests.length, 3);
  assert.deepEqual(warnings, []);
});

test('strict: stops when the API is not available', async () => {
  const { requests, result } = await load(down, { strict: true });
  await assert.rejects(result, /app: fetch failed/);
  assert.ok(!requests.some(({ url }) => url === live));
});

test('not strict: uses the data of the live site, without sending it the token', async () => {
  const published = { app: { version: '1.0', date: '2026-01-01T00:00:00Z', downloads: 5 }, other: { version: '9' } };
  const { requests, warnings, result } = await load((url) => (url === live ? Response.json(published) : down()), { token: 'abc' });
  assert.deepEqual(Object.fromEntries(await result), { app: published.app });
  assert.equal(requests.at(-1).url, live);
  assert.equal(requests.at(-1).headers, undefined);
  assert.equal(warnings.length, 1);
});

test('only the failing app falls back', async () => {
  const { result } = await load(
    (url) => {
      if (url === live) return Response.json({ app: { version: '1.0' }, good: { version: '1.0' } });
      return url.includes('me/good') ? Response.json([release('v2.0', '2026-01-01T00:00:00Z')]) : down();
    },
    {},
    [source, { id: 'good', repo: 'me/good' }],
  );
  assert.equal((await result).get('app').version, '1.0');
  assert.equal((await result).get('good').version, '2.0');
});

test('a counter that is switched off does not come back from the live data', async () => {
  const { result } = await load(
    (url) => (url === live ? Response.json({ app: { version: '1.0', downloads: 5 } }) : down()),
    {},
    [{ id: 'app', repo: 'me/app' }],
  );
  assert.deepEqual((await result).get('app'), { version: '1.0' });
});

test('without any source the data is left out', async () => {
  for (const answer of [down, (url) => (url === live ? new Response('<html>') : down())]) {
    const { warnings, result } = await load(answer);
    assert.equal((await result).size, 0);
    assert.match(warnings.at(-1), /no earlier data/);
  }
});

test('a wrong repository name always stops, without repeating the request', async () => {
  const { requests, result } = await load(() => new Response('', { status: 404 }));
  await assert.rejects(result, /app: repo "me\/app" does not exist or is private/);
  assert.equal(requests.length, 1);
});

test('warns about a pattern without files', async () => {
  const { warnings, result } = await load(() => Response.json([release('v1', '2026-01-01T00:00:00Z', { 'Other.zip': 1 })]));
  await result;
  assert.match(warnings[0], /no released file matches "App-\*\.dmg"/);
});
