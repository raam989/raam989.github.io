import { actionsOf } from './actions';
import type { Project, ProjectText } from './projects';
import type { ReleaseInfo } from './releases';
import { site } from './site';

const systems = { mac: 'macOS', windows: 'Windows', linux: 'Linux', android: 'Android' } as const;

interface Page {
  url: string;
  image: string;
}

/** Description of an app for search engines (schema.org). Missing values are left out by JSON. */
export function appData(project: Project, text: ProjectText, release: ReleaseInfo | undefined, { url, image }: Page) {
  const { name, kind, status, platforms, license, languages } = project.data;
  const main = status === 'soon' ? undefined : actionsOf(project).find((action) => action.primary);
  return {
    '@context': 'https://schema.org',
    '@type': kind === 'game' ? ['VideoGame', 'SoftwareApplication'] : 'SoftwareApplication',
    name,
    url,
    image,
    description: text.data.intro,
    author: { '@type': 'Person', name: '2six', url: site.github },
    inLanguage: languages,
    operatingSystem: platforms.map((platform) => systems[platform]).join(', ') || undefined,
    softwareVersion: release?.version,
    dateModified: release?.date,
    license: license && `https://spdx.org/licenses/${license}.html`,
    downloadUrl: main?.type === 'download' ? main.href : undefined,
    offers: main && kind !== 'game' ? { '@type': 'Offer', price: '0', priceCurrency: 'USD' } : undefined,
  };
}
