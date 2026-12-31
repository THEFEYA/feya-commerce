import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { type AtelierNote, excerpt, reviewMessage } from '../../lib/atelierNotes.ts';

test('approved selection keeps product and studio reviews separate and uses local media', () => {
  const data: Record<string, AtelierNote[]> = JSON.parse(readFileSync('lib/publishedAtelierNotes.json','utf8'));
  const groups = Object.values(data);
  const items = groups.flat();
  assert.equal(groups.length, 73);
  assert.equal(groups.filter(g => g[0].studio).length, 16);
  assert.equal(items.filter(i => i.studio).length, 19);
  assert.equal(items.length, 168);
  assert.equal(new Set(items.map(i => i.text)).size, items.length);
  assert.equal(items.filter(i => i.photo).length, 24);
  for (const group of groups) {
    for (const [n, item] of group.entries()) {
      assert.equal(item.studio, group[0].studio);
      assert.ok(item.rating >= 1 && item.rating <= 5 && item.text.trim());
      assert.ok(!n || group[n-1].date >= item.date);
      if (item.photo) {
        assert.ok(!item.studio);
        assert.match(item.photo, /^\/reviews\/[a-f0-9]{20}\.jpg$/);
        assert.ok(existsSync('public' + item.photo));
      }
    }
  }
});

test('long text expands from a short excerpt and mail draft identifies the product', () => {
  assert.equal(excerpt('Short'), 'Short');
  assert.ok(excerpt('Long review '.repeat(30)).endsWith('…'));
  assert.match(reviewMessage('Outfit', 'abc', '', 4, 'Good fit'), /Piece ID: abc\nRating: 4\/5\n\nGood fit/);
});
