import type { Project } from './projects';

export type Kind = Project['data']['kind'];

export interface Category {
  kind: Kind;
  /** Default-language path of the category page. */
  path: string;
}

/** Fixed order of the categories. */
const all: readonly Category[] = [
  { kind: 'desktop', path: '/desktop/' },
  { kind: 'mobile', path: '/mobile/' },
  { kind: 'web', path: '/web/' },
  { kind: 'game', path: '/games/' },
];

/** Number of apps from which every kind gets its own category. Below it only the games do. */
const FILTER_FROM = 6;

/**
 * Categories that have a page and a menu link. The home page shows its filter
 * when this returns at least two.
 */
export function categoriesOf(apps: readonly { data: { kind: Kind } }[]): Category[] {
  const present = all.filter(({ kind }) => apps.some((app) => app.data.kind === kind));
  if (present.length < 2) return [];
  return apps.length < FILTER_FROM ? present.filter(({ kind }) => kind === 'game') : present;
}
