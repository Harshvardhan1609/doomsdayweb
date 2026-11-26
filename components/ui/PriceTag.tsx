import { cn } from '@/lib/utils/cn';

export interface PriceTagProps {
  paise: number;
  className?: string;
  label?: string;
}

/**
 * Formats integer paise in INR using Indian numbering (Intl 'en-IN') in Inter 600.
 */
export function formatInrFromPaise(paise: number): string {
  if (!Number.isInteger(paise)) {
    throw new RangeError('PriceTag requires integer paise');
  }
  const rupees = paise / 100;
  const hasRemainder = paise % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasRemainder ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);

  return `₹${formatted}`;
}

export function PriceTag({ paise, className, label }: PriceTagProps) {
  return (
    <span className={cn('inline-flex items-baseline gap-1.5 font-sans font-semibold tabular-nums', className)}>
      {label && <span className="text-[13px] font-normal text-gold-400">{label}</span>}
      <span>{formatInrFromPaise(paise)}</span>
    </span>
  );
}
