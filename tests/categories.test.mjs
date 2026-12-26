import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoriesOf } from '../src/lib/categories.ts';

const appsOf = (counts) =>
  Object.entries(counts).flatMap(([kind, count]) => Array.from({ length: count }, () => ({ data: { kind } })));
const kinds = (counts) => categoriesOf(appsOf(counts)).map((category) => category.kind);

test('one kind gives no category, however many apps there are', () => {
  assert.deepEqual(kinds({}), []);
  assert.deepEqual(kinds({ desktop: 3 }), []);
  assert.deepEqual(kinds({ desktop: 6 }), []);
  assert.deepEqual(kinds({ game: 8 }), []);
});

test('below six apps only the games get a category', () => {
  assert.deepEqual(kinds({ game: 1, desktop: 2 }), ['game']);
  assert.deepEqual(kinds({ desktop: 3, web: 2 }), []);
  assert.deepEqual(kinds({ desktop: 3, web: 1, game: 1 }), ['game']);
});

test('from six apps every present kind is listed in a fixed order', () => {
  assert.deepEqual(kinds({ game: 1, web: 2, desktop: 3 }), ['desktop', 'web', 'game']);
  assert.deepEqual(kinds({ web: 3, desktop: 3 }), ['desktop', 'web']);
  assert.deepEqual(kinds({ web: 1, mobile: 1, desktop: 4 }), ['desktop', 'mobile', 'web']);
});

test('the paths of the categories', () => {
  const paths = categoriesOf(appsOf({ desktop: 2, mobile: 1, web: 2, game: 2 })).map((category) => category.path);
  assert.deepEqual(paths, ['/desktop/', '/mobile/', '/web/', '/games/']);
});
