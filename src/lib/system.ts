import { t } from './i18n';
import type { Project } from './projects';

/** One line about the systems an app runs on, e.g. "Mac, later: Windows, Linux". */
export function systemLine(lang: string, { platforms, planned }: Project['data']): string {
  const names = (list: typeof platforms) => list.map((platform) => t(lang, `platform.${platform}`)).join(', ');
  const line = [names(platforms), planned.length > 0 ? `${t(lang, 'details.later')} ${names(planned)}` : '']
    .filter(Boolean)
    .join(', ');
  return line.charAt(0).toLocaleUpperCase(lang) + line.slice(1);
}
