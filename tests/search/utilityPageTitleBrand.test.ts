import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// app/layout.tsx appends " | TheFEYA" through its title template, so an indexable
// utility page must not repeat the brand suffix in its own title string.
const PAGES = ['about', 'care', 'contact', 'returns', 'shipping', 'size-guide'];

test('layout title template still appends the brand once', () => {
  assert.match(readFileSync('app/layout.tsx', 'utf8'), /template: '%s \| TheFEYA'/);
});

test('indexable utility pages do not double the brand suffix', () => {
  for (const page of PAGES) {
    const source = readFileSync(`app/${page}/page.tsx`, 'utf8');
    const title = source.match(/\btitle:\s*'([^']+)'/)?.[1];
    assert.ok(title, `${page} has a metadata title`);
    assert.doesNotMatch(title, /\| TheFEYA$/, `${page} title repeats the brand suffix`);
  }
});
