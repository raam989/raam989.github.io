import { getCollection, type CollectionEntry } from 'astro:content';
import { categoriesOf } from './categories';
import { locales } from './i18n';

export type Project = CollectionEntry<'projects'>;
export type ProjectText = CollectionEntry<'projectTexts'>;

export interface Projects {
  /** Apps to show, sorted by `order`. */
  apps: Project[];
  textOf: (id: string, lang: string) => ProjectText;
}

/** Problems that involve more than one file. */
function findProblems(projects: Project[], texts: ProjectText[]): string[] {
  const problems: string[] = [];
  const byId = new Map(projects.map((project) => [project.id, project]));
  const textIds = new Set(texts.map((text) => text.id));

  for (const { id } of projects) {
    for (const lang of locales) {
      if (!textIds.has(`${id}/${lang}`)) problems.push(`${id} / ${lang}.md: file is missing`);
    }
  }

  for (const text of texts) {
    const [id, lang] = text.id.split('/');
    const where = `${id} / ${lang}.md`;
    const project = byId.get(id);
    if (!project) {
      problems.push(`${where}: the folder has no project.yaml`);
      continue;
    }
    if (!locales.includes(lang)) {
      problems.push(`${where}: unknown language, there is no src/i18n/${lang}.json`);
      continue;
    }

    const shots = project.data.screenshots.map((shot) => shot.id);
    for (const shot of shots) {
      if (!Object.hasOwn(text.data.captions, shot)) problems.push(`${where}: captions.${shot} is missing`);
    }
    for (const caption of Object.keys(text.data.captions)) {
      if (!shots.includes(caption)) {
        problems.push(`${where}: captions.${caption} has no matching screenshot in project.yaml`);
      }
    }
    text.data.install.forEach((step, index) => {
      if (!project.data.platforms.includes(step.platform)) {
        problems.push(`${where}: install[${index}].platform "${step.platform}" is not in platforms of project.yaml`);
      }
    });
  }

  return problems.sort();
}

/** Loads and cross-checks all apps. Drafts are listed only by the dev server. */
export async function loadProjects(): Promise<Projects> {
  const projects = await getCollection('projects');
  const texts = await getCollection('projectTexts');

  const problems = findProblems(projects, texts);
  if (problems.length > 0) throw new Error(`Content problems:\n${problems.join('\n')}`);

  const byId = new Map(texts.map((text) => [text.id, text]));
  return {
    apps: projects
      .filter((project) => import.meta.env.DEV || !project.data.draft)
      .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)),
    textOf: (id, lang) => byId.get(`${id}/${lang}`)!,
  };
}

/** Default-language path of the detail page of an app. */
export function sectionPath(project: Project): string {
  return `/${project.data.kind === 'game' ? 'games' : 'apps'}/${project.id}/`;
}

/** Route parameters of the detail pages in one section. */
export async function detailPaths(section: 'apps' | 'games') {
  const { apps } = await loadProjects();
  return apps
    .filter((project) => sectionPath(project).startsWith(`/${section}/`))
    .map((project) => ({ params: { id: project.id }, props: { id: project.id } }));
}

/** Route parameters of the category pages that exist. */
export async function categoryPaths() {
  const { apps } = await loadProjects();
  return categoriesOf(apps).map(({ kind, path }) => ({ params: { category: path.replaceAll('/', '') }, props: { kind } }));
}
