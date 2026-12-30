export type AtelierNote = { date: string; text: string; rating: 4 | 5; photo?: string; rotate90?: boolean };
type Preview = { id: string; slug: string; items: AtelierNote[] }[];

export function readSelection(input: string): Preview {
  if (!input || input.length > 2000000) throw new Error();
  const data = JSON.parse(input);
  if (data.schema !== 'TheFEYA_review_match_20610132_v1' || !Array.isArray(data.selected)) throw new Error();
  const groups = new Map<string, Preview[number]>();
  for (const row of data.selected) {
    const { canonical_product_id: id, slug, review_date: date, text, rating, photo } = row;
    if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)
      || typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)
      || typeof text !== 'string' || !text.trim() || text.length > 2000
      || (rating !== 4 && rating !== 5) || typeof date !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))
      || (photo && (typeof photo !== 'string' || !/^https:\/\/i\.etsystatic\.com\/iap\/[\w./-]+\.jpg(\?version=\d+)?$/.test(photo)))) throw new Error();
    if (!groups.has(id)) groups.set(id, { id, slug, items: [] });
    groups.get(id)?.items.push({ date, text, rating, photo: photo || undefined, rotate90: row.rotate90 === true });
  }
  if (!groups.size) throw new Error();
  return [...groups.values()];
}
