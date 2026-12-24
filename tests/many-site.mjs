// Builds a second site with 12 apps into .many/, to try the layout with a long list and extreme content.
// Run: npm run build:many
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const TOTAL = 12;
const root = resolve(import.meta.dirname, '..');
const out = join(root, '.many');
const projects = join(out, 'src', 'content', 'projects');
const images = join(root, 'src', 'content', 'projects', 'rust-view', 'img');

const shot = { file: './img/adjust.webp', id: 'main' };
const desktop = { kind: 'desktop', status: 'released', repo: 'example/sample', downloads: { include: ['*.zip'] } };
const web = { kind: 'web', status: 'released', links: { open: 'https://example.com/' } };
const links = {
  itch: 'https://example.itch.io/sample',
  steam: 'https://store.steampowered.com/app/0',
  video: 'https://example.com/video',
};

/** The cases that must be covered. */
const cases = [
  { id: 'sample-web', name: 'Sample Web', ...web, screenshots: [shot] },
  { id: 'sample-game', name: 'Sample Game', kind: 'game', status: 'released', links, cover: './img/banner.webp', screenshots: [shot] },
  { id: 'sample-steam', name: 'Sample Steam Game', kind: 'game', status: 'released', links: { steam: links.steam }, screenshots: [shot] },
  {
    id: 'sample-long-name',
    name: 'The Exceptionally Long Name of a Sample App That Goes On and On Until It Needs Several Lines',
    ...desktop,
    cover: './img/banner.webp',
  },
  { id: 'sample-long-word', name: 'Supercalifragilisticexpialidociouspneumonoultramicroscopic', ...web },
  // No cover, no screenshot, no features and no notes: the empty sections must disappear.
  { id: 'sample-bare', name: 'Sample Bare', ...desktop, bare: true },
  { id: 'sample-soon', name: 'Sample Soon', kind: 'web', status: 'soon', planned: ['mac', 'linux'] },
  { id: 'sample-beta', name: 'Sample Beta', ...desktop, status: 'beta', platforms: ['mac'], screenshots: [shot], install: true },
  { id: 'sample-archived', name: 'Sample Archived', ...desktop, status: 'archived', cover: './img/banner.webp' },
];

function writeApp({ id, bare = false, install = false, ...data }, order) {
  const dir = join(projects, id);
  mkdirSync(join(dir, 'img'), { recursive: true });
  for (const file of ['icon.png', 'banner.webp', 'adjust.webp']) cpSync(join(images, file), join(dir, 'img', file));
  const project = { order, icon: './img/icon.png', languages: ['en', 'hu'], ...data };
  writeFileSync(join(dir, 'project.yaml'), `${JSON.stringify(project, null, 2)}\n`);
  for (const lang of ['en', 'hu']) {
    const text = {
      tagline: `A generated app for trying the layout (${lang})`,
      intro: `This app exists only in the trial site. It shows how a long list looks (${lang}).`,
      features: bare ? [] : [{ title: 'Feature', text: 'What it does.' }],
      captions: data.screenshots ? { main: 'Main window' } : {},
      install: install ? [{ platform: 'mac', needs: 'macOS 14', text: 'Run this:', command: 'xattr -cr /Applications/Sample.app' }] : [],
      notes: bare ? [] : ['A generated note.'],
    };
    writeFileSync(join(dir, `${lang}.md`), `---\n${JSON.stringify(text, null, 2)}\n---\n`);
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const name of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
  cpSync(join(root, name), join(out, name), { recursive: true });
}

// Drafts are left out, and real apps beyond the free places too, so that the total stays fixed.
const real = [];
for (const entry of readdirSync(projects, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === '_template') continue;
  const file = join(projects, entry.name, 'project.yaml');
  const yaml = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (/^draft\s*:\s*true\b/im.test(yaml)) rmSync(join(projects, entry.name), { recursive: true });
  else real.push({ id: entry.name, order: Number(/^order\s*:\s*(\d+)/m.exec(yaml)?.[1] ?? 0) });
}
real.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
for (const { id } of real.splice(TOTAL - cases.length)) rmSync(join(projects, id), { recursive: true });

const fillers = Array.from({ length: TOTAL - cases.length - real.length }, (_, index) => ({
  id: `sample-filler-${index + 1}`,
  name: `Sample Filler ${index + 1}`,
  ...desktop,
}));
[...cases, ...fillers].forEach((app, index) => writeApp(app, 100 + index));

const astro = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');
const build = spawnSync(process.execPath, [astro, 'build'], {
  cwd: out,
  stdio: 'inherit',
  // A closed local port: the build must not need the network.
  // Not a scheduled run either, because that stops when there is no release data.
  env: { ...process.env, GITHUB_API_URL: 'http://127.0.0.1:9', GITHUB_EVENT_NAME: '' },
});
process.exit(build.status ?? 1);
