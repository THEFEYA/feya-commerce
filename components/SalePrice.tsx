import {formatPrice} from '@/lib/storefront';

type PriceProps = {
  regular?: number | null;
  previous?: number | null;
  sale?: number | null;
  currency?: string;
  variant?: 'card' | 'pdp' | 'cart';
  testidPrefix?: string;
  discountPercent?: number | null;
};

export function SalePrice({regular, previous, sale, currency = 'EUR', variant = 'card', testidPrefix = 'price'}: PriceProps) {
  const amount = sale ?? regular;
  const hasSale = amount != null && Math.max(regular ?? 0, previous ?? 0) > amount;
  const sizes = {
    card: ['text-[16px] sm:text-[17px] lg:text-[19px]', 'text-[11px] sm:text-[12px]'],
    pdp: ['text-[32px] lg:text-[38px]', 'text-[16px]'],
    cart: ['text-[24px]', 'text-[13px]'],
  }[variant];
  const currentClass = 'font-price text-gold-grad tabular-nums ' + sizes[0];
  if (!hasSale || amount == null) return <span className={currentClass} data-testid={testidPrefix+'-regular'}>{formatPrice(amount,currency)}</span>;

  const reference = (was: number | null | undefined, mode = '') => {
    if (was == null || was <= amount) return null;
    const percent = Math.round((1 - amount / was) * 100);
    return <span className={`items-baseline gap-1.5 ${mode || 'inline-flex'}`}>
      <del className={`font-price-strike text-[var(--smoke)] tabular-nums line-through ${sizes[1]}`} data-testid={testidPrefix+'-was'}>
        <span className="sr-only">Previous price </span>{formatPrice(was,currency)}
      </del>
      {variant !== 'card' && percent > 0 && <span className="text-xs text-[var(--gold)]" data-testid={testidPrefix+'-sale-note'}>(−{percent}%)</span>}
    </span>;
  };
  return <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5" data-testid={testidPrefix+'-sale-wrapper'}>
    <span className={currentClass} data-testid={testidPrefix+'-sale'}><span className="sr-only">Current price </span>{formatPrice(amount,currency)}</span>
    {previous != null && previous !== regular
      ? <>
        {variant === 'pdp' && regular != null ? <span className="price-reference-low inline-flex flex-col gap-0.5 text-xs leading-tight text-[var(--bone-dim)]">
          <span>Lowest price in 30 days before sale <span className="tabular-nums">{formatPrice(regular,currency)}</span></span>
          <span>Last regular price <span className="tabular-nums">{formatPrice(previous,currency)}</span></span>
        </span> : reference(regular,'price-reference-low inline-flex')}
        {reference(previous,'price-reference-recent hidden')}
      </>
      : reference(regular)}
  </span>;
}
