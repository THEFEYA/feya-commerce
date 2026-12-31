import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { type AtelierNote, excerpt, orderAtelierNotes, reviewMessage } from '../../lib/atelierNotes.ts';

test('approved selection keeps product and studio reviews separate and uses local media', () => {
  const data: Record<string, AtelierNote[]> = JSON.parse(readFileSync('lib/publishedAtelierNotes.json','utf8'));
  const groups = Object.values(data);
  const items = groups.flat();
  assert.equal(groups.length, 75);
  assert.equal(groups.filter(g => g[0].studio).length, 17);
  assert.equal(items.filter(i => i.studio).length, 20);
  assert.equal(items.length, 170);
  assert.equal(new Set(items.map(i => i.text)).size, items.length);
  assert.equal(items.filter(i => i.photo).length, 25);
  for (const group of groups) {
    for (const [n, item] of group.entries()) {
      assert.match(item.date, /^\d{4}-\d{2}-\d{2}$/);
      if (item.fragment) assert.ok(item.text.endsWith('…'));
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

test('photos first, then newest first in each group, stable ties and no source mutation', () => {
  const note = (text: string, date: string, photo?: string) => ({ text, date, photo, rating: 5 });
  const a = note('A', '2026-01-03'), b = note('B', '2024-12-30', '/b.jpg');
  const c = note('C', '2025-02-01', '/c.jpg'), d = note('D', '2026-01-03');
  const e = note('E', '2025-01-18');
  const source = Object.freeze([e, a, b, d, c]);
  assert.deepEqual(orderAtelierNotes(source), [c, b, a, d, e]);
  assert.deepEqual(orderAtelierNotes([e, a]), [a, e]);
  assert.deepEqual(orderAtelierNotes([]), []);
  assert.deepEqual(orderAtelierNotes([b]), [b]);
});
