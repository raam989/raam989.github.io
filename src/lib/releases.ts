import { z } from 'astro/zod';


/** What the site shows about the releases of one app. */
export interface ReleaseInfo {
  version?: string;
  /** Date of the latest release, ISO 8601. */
  date?: string;
  downloads?: number;
}

export interface ReleaseSource {
  id: string;
  repo: string;
  /** File name patterns that count as downloads. Without them there is no download count. */
  include?: string[];
}

export interface LoadOptions {
  apiUrl: string;
  /** The published copy of the data, used when the API is not available. */
  fallbackUrl: string;
  /** Stop instead of using the fallback. */
  strict: boolean;
  token?: string;
  warn: (message: string) => void;
  fetch?: typeof fetch;
  /** Waiting time before each repeated request, in milliseconds. */
  retryDelays?: number[];
}

const releasesSchema = z.array(
  z.object({
    tag_name: z.string(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    published_at: z.string().nullable(),
    assets: z.array(z.object({ name: z.string(), download_count: z.number() })),
  }),
);
export type Release = z.infer<typeof releasesSchema>[number];

const publishedSchema = z.record(
  z.string(),
  z.object({
    version: z.string().optional(),
    date: z.iso.datetime().optional(),
    downloads: z.number().int().nonnegative().optional(),
  }),
);

/** The repository is wrong in the content, as opposed to GitHub not being available. */
class RepoNotFound extends Error {}

const PAGE_SIZE = 100;
const TIMEOUT = 15_000;

/** Whether a file name fits a pattern where `*` stands for any text. */
export function matches(pattern: string, name: string): boolean {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${source}$`).test(name);
}

/** Compares versions by their numbers: "1.0" equals "1.0.0", and "1.10" is newer than "1.9". */
export function isOlder(version: string, than: string): boolean {
  const numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
  const [a, b] = [numbers(version), numbers(than)];
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}

/** Version and date of the newest stable release, and the downloads of all releases. */
export function summarize(releases: Release[], include?: string[]): ReleaseInfo {
  const published = releases.filter((release) => !release.draft);
  const [latest] = published
    .filter((release) => !release.prerelease && release.published_at)
    .sort((a, b) => Date.parse(b.published_at!) - Date.parse(a.published_at!));

  const info: ReleaseInfo = {};
  if (latest) {
    info.version = latest.tag_name.replace(/^v(?=\d)/i, '');
    info.date = latest.published_at!;
  }
  if (include && published.length > 0) {
    info.downloads = published
      .flatMap((release) => release.assets)
      .filter((asset) => include.some((pattern) => matches(pattern, asset.name)))
      .reduce((sum, asset) => sum + asset.download_count, 0);
  }
  return info;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** All releases of a repository. */
async function fetchReleases(repo: string, options: LoadOptions): Promise<Release[]> {
  const { apiUrl, token, fetch: request = fetch } = options;
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'user-agent': 'static-site-build',
  };
  if (token) headers.authorization = `Bearer ${token}`;

  const releases: Release[] = [];
  for (let page = 1; ; page++) {
    const response = await request(`${apiUrl}/repos/${repo}/releases?per_page=${PAGE_SIZE}&page=${page}`, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (response.status === 404) throw new RepoNotFound(`repo "${repo}" does not exist or is private`);
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${repo}`);
    const batch = releasesSchema.parse(await response.json());
    releases.push(...batch);
    if (batch.length < PAGE_SIZE) return releases;
  }
}

/** A short outage should not matter, so a failed request is repeated a few times. */
async function fetchWithRetry(repo: string, options: LoadOptions): Promise<Release[]> {
  const delays = options.retryDelays ?? [1000, 4000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchReleases(repo, options);
    } catch (error) {
      if (error instanceof RepoNotFound || attempt >= delays.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
}

/** The data on the live site, or nothing if that is not available either. */
async function fetchPublished({ fallbackUrl, warn, fetch: request = fetch }: LoadOptions) {
  try {
    const response = await request(fallbackUrl, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!response.ok) throw new Error(`the answer was ${response.status}`);
    return publishedSchema.parse(await response.json());
  } catch (error) {
    warn(`no earlier data at ${fallbackUrl} (${messageOf(error)}), versions and downloads are left out`);
    return {};
  }
}

/** Release data by app id. Apps without any data are missing from the result. */
export async function loadReleases(sources: ReleaseSource[], options: LoadOptions): Promise<Map<string, ReleaseInfo>> {
  const { strict, warn } = options;
  const results = await Promise.allSettled(sources.map((source) => fetchWithRetry(source.repo, options)));

  const failures = results.flatMap((result, index) =>
    result.status === 'rejected' ? [{ id: sources[index].id, reason: result.reason as unknown }] : [],
  );
  const blocking = failures.filter(({ reason }) => strict || reason instanceof RepoNotFound);
  if (blocking.length > 0) {
    throw new Error(`Release data problems:\n${blocking.map(({ id, reason }) => `${id}: ${messageOf(reason)}`).join('\n')}`);
  }

  for (const { id, reason } of failures) warn(`${id}: ${messageOf(reason)}, using the data of the live site`);
  const published = failures.length > 0 ? await fetchPublished(options) : {};

  const infos = new Map<string, ReleaseInfo>();
  results.forEach((result, index) => {
    const { id, include } = sources[index];
    let info: ReleaseInfo | undefined;
    if (result.status === 'fulfilled') {
      const releases = result.value;
      info = summarize(releases, include);
      const names = releases.flatMap((release) => release.assets.map((asset) => asset.name));
      for (const pattern of include ?? []) {
        if (!names.some((name) => matches(pattern, name))) warn(`${id}: no released file matches "${pattern}"`);
      }
    } else if (Object.hasOwn(published, id)) {
      info = { ...published[id] };
      if (!include) delete info.downloads;
    }
    if (info && Object.keys(info).length > 0) infos.set(id, info);
  });
  return infos;
}
