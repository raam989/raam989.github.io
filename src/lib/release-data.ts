import { locales } from './i18n';
import { loadProjects } from './projects';
import { isOlder, loadReleases, type ReleaseInfo } from './releases';

const warn = (message: string) => console.warn(`[releases] ${message}`);

async function load(): Promise<Map<string, ReleaseInfo>> {
  const { apps, textOf } = await loadProjects();
  const sources = apps.flatMap(({ id, data }) =>
    data.repo ? [{ id, repo: data.repo, include: data.showDownloads ? data.downloads.include : undefined }] : [],
  );

  const releases = await loadReleases(sources, {
    apiUrl: process.env.GITHUB_API_URL || 'https://api.github.com',
    fallbackUrl: new URL('/data/releases.json', import.meta.env.SITE).href,
    strict: process.env.GITHUB_EVENT_NAME === 'schedule',
    token: process.env.GITHUB_TOKEN,
    warn,
  });

  for (const { id, data } of apps) {
    const version = releases.get(id)?.version;
    if (!version) continue;
    for (const lang of locales) {
      const { news } = textOf(id, lang).data;
      if (news && isOlder(news.version, version)) {
        warn(`${id} / ${lang}.md: news.version is ${news.version}, but ${version} is already released`);
      }
    }
    if (data.status === 'soon') warn(`${id}: status is "soon", but ${version} is already released`);
  }
  return releases;
}

let releases: ReturnType<typeof load> | undefined;

/** Release data by app id, requested once per build or dev server run. */
export function releaseData(): Promise<Map<string, ReleaseInfo>> {
  return (releases ??= load());
}
