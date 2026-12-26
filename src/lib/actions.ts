import type { Project } from './projects';

export interface Action {
  type: 'download' | 'open' | 'itch' | 'steam' | 'video' | 'source';
  href: string;
  /** The main button of the app. */
  primary: boolean;
}

/** Buttons of an app, derived from its kind, status and links. */
export function actionsOf({ data }: Project): Action[] {
  const { kind, status, repo, links } = data;
  const actions: Action[] = [];
  const add = (type: Action['type'], href: string | undefined, primary = false) => {
    if (href) actions.push({ type, href, primary });
  };
  const github = repo && `https://github.com/${repo}`;

  if (status !== 'soon') {
    if (kind === 'desktop' || kind === 'mobile') add('download', github && `${github}/releases/latest`, true);
    if (kind === 'web') add('open', links.open, true);
    if (kind === 'game') {
      add('itch', links.itch, true);
      add('steam', links.steam, !links.itch);
    }
  }
  if (kind === 'game') add('video', links.video);
  add('source', github);
  return actions;
}
