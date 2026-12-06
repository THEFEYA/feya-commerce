import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { FeyaColorSwatch } from '@/components/FeyaColorSwatch';
import {SalePrice} from '@/components/SalePrice';
import { formatPrice } from '@/lib/storefront';
import type { HomeEditorialPiece } from '@/lib/homeEditorialCatalog';
import s from './homeEditorial.module.css';

const armorCaptions: Record<string, string> = {
  '85752f94-b2d7-465e-ace2-40bb77977461': 'Silver Sci-Fi Armor',
  '4da73818-2f50-43de-b326-8b2c63b17983': 'Gold Cyberpunk Armor',
  'b0b2a75c-f301-45d6-857c-dd6575862619': 'White Futuristic Armor',
  'e51e0a66-8358-41f9-bd51-2ab4833b24b3': 'Silver Captain Armor',
};

export const editorialPieceSizes = '(max-width: 650px) 46vw, (max-width: 1050px) 25vw, 16vw';

export function CollectionButton({ href, children, label }: { href: string; children: string; label?: string }) {
  return <Link href={href} prefetch={false} aria-label={label} className={s.cta}>
    {children}<ArrowUpRight size={14} aria-hidden="true" />
  </Link>;
}

export function EditorialPiece({ piece, angled = false }: { piece: HomeEditorialPiece; angled?: boolean }) {
  const price = piece.sale ?? piece.regular;
  return (
    <Link href={piece.href} prefetch={false} className={`${s.piece} ${angled ? s.angled : ''}`}
      data-testid={`home-piece-${piece.id}`} title={piece.title} aria-label={`${piece.title}${price == null ? '' : `, ${formatPrice(price, piece.currency)}`}`}>
      <div className={s.pieceMedia}>
        <Image src={piece.image} alt={piece.alt} fill
          style={angled && piece.image.endsWith('7777842881_jqk2.webp') ? { objectPosition: '0% 0%' } : undefined}
          sizes={editorialPieceSizes} />
      </div>
      <div className={s.pieceCaption}>
        <span className={s.pieceTitle}>{(angled && armorCaptions[piece.id]) || piece.title}</span>
        {price != null && <span className={s.cost}><SalePrice sale={price} regular={piece.regular} previous={piece.previous} currency={piece.currency} /></span>}
        {!angled && piece.colors.length > 0 && <span className={s.swatches} aria-label={piece.colors.join(', ')}>
          {piece.colors.slice(0, 3).map(color => <FeyaColorSwatch key={color} color={color} size={11} />)}
        </span>}
      </div>
    </Link>
  );
}
