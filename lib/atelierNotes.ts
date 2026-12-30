export type AtelierNote = {
  date: string;
  text: string;
  rating: number;
  author?: string;
  photo?: string;
  rotate90?: boolean;
  narrow?: boolean;
};

// Preview fixtures contain only display fields. The URL fragment is not sent to
// the server. No token, customer record or unprotected review is stored in git.
function bytes(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

export async function openNotes(id: string, token: string, sealed: string) {
  const key = await crypto.subtle.importKey('raw', bytes(token), 'AES-GCM', false, ['decrypt']);
  const data = bytes(sealed);
  const buffer = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: data.slice(0, 12), additionalData: new TextEncoder().encode(id)
  }, key, data.slice(12));
  return JSON.parse(new TextDecoder().decode(buffer)) as AtelierNote[];
}

export function previewLink(hash: string) {
  return /^#reviews-([a-zA-Z0-9_-]{43})$/.exec(hash)?.[1];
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
