import 'server-only';
import { orderAtelierNotes, type AtelierNote } from './atelierNotes';
import published from './publishedAtelierNotes.json';

// Selected reviews are separate from native product ratings and structured data.
// Send only the display fields for this product to the storefront.
const byProduct: Record<string, AtelierNote[]> = published;

export function publishedAtelierNotes(id: string): AtelierNote[] {
  return Object.hasOwn(byProduct, id) ? orderAtelierNotes(byProduct[id]) : [];
}
