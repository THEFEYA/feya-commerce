import {formatPrice} from '@/lib/storefront';
import {storefrontSaleMinor, STOREFRONT_SALE_PERCENT} from '@/lib/storefrontSaleMath';

type PriceProps = {
  regular?: number | null;
  previous?: number | null;
  sale?: number | null;
  currency?: string;
  variant?: 'card' | 'pdp' | 'cart';
  testidPrefix?: string;
  compact?: boolean;
  discountPercent?: number | null;
};

export function SalePrice({regular, previous, sale, currency = 'EUR', variant = 'card', compact = false, testidPrefix = 'price'}: PriceProps) {
  const amount = sale ?? regular;
  const before = previous ?? regular;
  const sizes = compact ? ['text-[16px]', 'text-[13px]'] : {
    card: ['text-[16px] sm:text-[17px] lg:text-[19px]', 'text-[11px] sm:text-[12px]'],
    pdp: ['text-[32px] lg:text-[38px]', 'text-[16px]'],
    cart: ['text-[24px]', 'text-[13px]'],
  }[variant];
  const currentClass = 'font-price text-gold-grad tabular-nums ' + sizes[0];
  if (amount == null || before == null || before <= amount)
    return <span className={currentClass} data-testid={testidPrefix+'-regular'}>{formatPrice(amount,currency)}</span>;
  const cents = Math.round(amount * 100);
  const original = Math.round(before * 100);
  const percent = storefrontSaleMinor(original) === cents ? STOREFRONT_SALE_PERCENT : Number(((1 - cents / original) * 100).toFixed(2));
  return <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5" data-testid={testidPrefix+'-sale-wrapper'}>
    <span className={currentClass} data-testid={testidPrefix+'-sale'}><span className="sr-only">Current price </span>{formatPrice(amount,currency)}</span>
    <del className={`font-price-strike text-[var(--smoke)] tabular-nums line-through ${sizes[1]}`} data-testid={testidPrefix+'-was'}>
      <span className="sr-only">Regular price before this promotion </span>{formatPrice(before,currency)}
    </del>
    {percent > 0 && <span className={`whitespace-nowrap text-[var(--smoke)] ${variant === 'card' ? 'text-[11px]' : 'text-xs'}`} data-testid={testidPrefix+'-sale-note'}>(−{percent}%)</span>}
  </span>;
}
