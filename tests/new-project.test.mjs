import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createProject } from '../scripts/new-project.mjs';

function tempRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'new-project-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const template = join(root, 'src', 'content', 'projects', '_template');
  mkdirSync(join(template, 'img'), { recursive: true });
  writeFileSync(join(template, 'project.yaml'), 'draft: true\n');
  writeFileSync(join(template, 'img', '.gitkeep'), '');
  return root;
}

test('copies the template into a new folder', (t) => {
  const target = createProject('my-app', tempRoot(t));
  assert.ok(existsSync(join(target, 'project.yaml')));
  assert.ok(existsSync(join(target, 'img', '.gitkeep')));
});

test('refuses ids that are not kebab-case', (t) => {
  const root = tempRoot(t);
  for (const id of [undefined, '', 'My-App', 'my_app', '-app', 'app-', 'a--b', '../x', '_template']) {
    assert.throws(() => createProject(id, root), /Invalid id/, String(id));
  }
});

test('refuses an existing folder', (t) => {
  const root = tempRoot(t);
  createProject('my-app', root);
  assert.throws(() => createProject('my-app', root), /already exists/);
});
