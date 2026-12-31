export type AtelierNote = {
  date: string;
  text: string;
  rating: number;
  author?: string;
  studio?: boolean;
  photo?: string;
  rotate90?: boolean;
  narrow?: boolean;
  fragment?: boolean;
};

// ISO calendar dates sort lexically. Preserve the owner's order on ties.
export function orderAtelierNotes(items: readonly AtelierNote[]): AtelierNote[] {
  return [...items].sort((a, b) =>
    Number(Boolean(b.photo)) - Number(Boolean(a.photo)) || b.date.localeCompare(a.date)
  );
}

export function excerpt(text: string) {
  const chars = Array.from(text);
  if (chars.length <= 165) return text;
  const start = chars.slice(0, 154).join('');
  const word = start.lastIndexOf(' ');
  return (word > 90 ? start.slice(0, word) : start).trimEnd() + '…';
}

export function reviewMessage(title: string, id: string, name: string, rating: number, message: string) {
  return [title, 'Piece ID: ' + id, 'Rating: ' + rating + '/5', name.trim() && 'Display name: ' + name.trim(), '', message.trim()]
    .filter((line, i) => i !== 3 || !!line).join('\n');
}
