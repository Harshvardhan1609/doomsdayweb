export type BrandAssetVariant = 'lockup' | 'monogram' | 'school' | 'parent';

export interface BrandAssetMeta {
  src: string;
  width: number;
  height: number;
  minWidthPx: number;
  alt: string;
  altHi: string;
}

/**
 * Byte-for-byte preserved brand assets from public/brand.
 * Note: s-monogram was supplied as JPEG (1024x1024) on solid black; kept byte-for-byte without re-encoding.
 */
export const BRAND_ASSETS: Record<BrandAssetVariant, BrandAssetMeta> = {
  lockup: {
    src: '/brand/sinverse-lockup.png',
    width: 1024,
    height: 576,
    minWidthPx: 160,
    alt: 'SINVERSE DOOMSDAY — SIN School of AI',
    altHi: 'SINVERSE DOOMSDAY — सिन स्कूल ऑफ़ एआई',
  },
  monogram: {
    src: '/brand/s-monogram.jpg',
    width: 1024,
    height: 1024,
    minWidthPx: 24,
    alt: 'SINVERSE S monogram',
    altHi: 'SINVERSE S मोनोग्राम',
  },
  school: {
    src: '/brand/sin-school-of-ai.png',
    width: 791,
    height: 272,
    minWidthPx: 96,
    alt: 'SIN School of AI',
    altHi: 'सिन स्कूल ऑफ़ एआई',
  },
  parent: {
    src: '/brand/sin-technologies.png',
    width: 1024,
    height: 334,
    minWidthPx: 112,
    alt: 'SIN Technologies',
    altHi: 'सिन टेक्नोलॉजीज़',
  },
};
