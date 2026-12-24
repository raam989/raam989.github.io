// Create a new app folder from the template: npm run new-project -- <id>
import { cpSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Copies `_template` to `src/content/projects/<id>` under `root`. Returns the new folder. */
export function createProject(id, root) {
  if (!ID_RE.test(id ?? '')) {
    throw new Error(`Invalid id "${id ?? ''}": use lowercase letters, digits and hyphens, e.g. "my-app".`);
  }
  const projects = join(root, 'src', 'content', 'projects');
  const target = join(projects, id);
  if (existsSync(target)) throw new Error(`The folder already exists: ${target}`);
  cpSync(join(projects, '_template'), target, { recursive: true });
  return target;
}

if (import.meta.main) {
  try {
    const target = createProject(process.argv[2], resolve(import.meta.dirname, '..'));
    console.log(`Created ${target}

Fill in:
  project.yaml   name, kind, status, order, links or repo
  img/icon.png   required, the build stops without it
  *.md           tagline, intro and features in every language

The app is a draft: visible with "npm run dev" only. Remove "draft: true" to publish it.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
