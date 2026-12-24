import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { checkLocales } from '../scripts/check-locales.mjs';

function tempRoot(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'check-locales-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

const complete = {
  'src/i18n/en.json': '{ "a": "A", "b": "B" }',
  'src/i18n/xx.json': '{ "a": "A", "b": "B" }',
  'src/i18n/flags/en.svg': '<svg/>',
  'src/i18n/flags/xx.svg': '<svg/>',
  'src/content/projects/_template/en.md': '',
  'src/content/projects/_template/xx.md': '',
};

test('accepts complete translations', (t) => {
  assert.deepEqual(checkLocales(tempRoot(t, complete)), []);
});

test('reports every problem', (t) => {
  const root = tempRoot(t, {
    ...complete,
    'src/i18n/xx.json': '{ "a": " ", "c": "C" }',
    'src/content/projects/my-app/en.md': '',
  });
  assert.deepEqual(checkLocales(root), [
    'src/i18n/xx.json: missing key "b"',
    'src/i18n/xx.json: empty key "a"',
    'src/i18n/xx.json: extra key "c"',
    'my-app / xx.md: file is missing',
  ]);
});

test('reports a locale without a flag', (t) => {
  const root = tempRoot(t, complete);
  rmSync(join(root, 'src/i18n/flags/xx.svg'));
  assert.deepEqual(checkLocales(root), ['src/i18n/flags/xx.svg: file is missing']);
});

test('the real project is complete', () => {
  assert.deepEqual(checkLocales(join(import.meta.dirname, '..')), []);
});
