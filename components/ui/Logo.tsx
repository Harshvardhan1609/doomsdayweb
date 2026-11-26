import Image from 'next/image';
import type { CSSProperties } from 'react';
import { BRAND_ASSETS, type BrandAssetVariant } from '@/lib/config/brand';
import { cn } from '@/lib/utils/cn';

export interface LogoProps {
  variant: BrandAssetVariant;
  widthPx?: number;
  lightSurface?: boolean;
  withClearSpace?: boolean;
  priority?: boolean;
  locale?: 'en' | 'hi';
  className?: string;
}

/**
 * Renders an untouched brand asset from public/brand/ while enforcing:
 * - minimum widths (lockup >= 160px, monogram >= 24px)
 * - proportional clear space
 * - dark obsidian plate behind lockup on light surfaces
 * - intrinsic aspect ratio (no cropping, stretching, or recolouring)
 */
export function Logo({
  variant,
  widthPx,
  lightSurface = false,
  withClearSpace = true,
  priority = false,
  locale = 'en',
  className,
}: LogoProps) {
  const asset = BRAND_ASSETS[variant];
  const resolvedWidth = Math.max(widthPx ?? asset.minWidthPx, asset.minWidthPx);
  const resolvedHeight = Math.round((resolvedWidth * asset.height) / asset.width);

  const needsDarkPlate = lightSurface && (variant === 'lockup' || variant === 'monogram');
  const clearSpacePx = withClearSpace ? Math.max(8, Math.round(resolvedWidth * 0.08)) : 0;

  const wrapperStyle: CSSProperties = {
    padding: clearSpacePx ? `${clearSpacePx}px` : undefined,
  };

  return (
    <span
      style={wrapperStyle}
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        needsDarkPlate && 'rounded-[4px] border border-gold-500/30 bg-obsidian-950',
        variant === 'monogram' && 'rounded-[4px] bg-obsidian-950',
        className,
      )}
    >
      <Image
        src={asset.src}
        alt={locale === 'hi' ? asset.altHi : asset.alt}
        width={resolvedWidth}
        height={resolvedHeight}
        sizes={`${resolvedWidth}px`}
        priority={priority}
        style={{
          width: `${resolvedWidth}px`,
          height: `${resolvedHeight}px`,
          minWidth: `${asset.minWidthPx}px`,
        }}
        className="block select-none object-contain"
      />
    </span>
  );
}
