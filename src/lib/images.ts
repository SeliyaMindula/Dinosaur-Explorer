/**
 * Responsive image helpers.
 *
 * `npm run images` (scripts/optimize-images.js) writes WebP copies of every
 * dataset image to public/images/opt/ and lists them in imageVariants.json.
 * These helpers use those copies when they exist and fall back to the
 * original file otherwise, so a newly added image never breaks.
 */
import variants from '../data/imageVariants.json';
import credits from '../data/imageCredits.json';
import { publicAsset } from './assets';

interface Variant {
  width: number;
  height: number;
  widths: number[];
}

const VARIANTS = variants as Record<string, Variant>;

function split(src: string) {
  const i = src.lastIndexOf('/');
  return { dir: src.slice(0, i), file: src.slice(i + 1) };
}

function variantUrl(dir: string, file: string, w: number) {
  return `${dir}/opt/${file.replace(/\.[^.]+$/, '')}-${w}.webp`;
}

export interface ResponsiveImage {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
}

/** src/srcSet/intrinsic size for an <img> of a dataset image. */
export function responsiveImage(src: string): ResponsiveImage {
  const { dir, file } = split(src);
  const v = VARIANTS[file];
  if (!v) return { src };
  return {
    src,
    srcSet: v.widths.map((w) => `${variantUrl(dir, file, w)} ${w}w`).join(', '),
    width: v.width,
    height: v.height,
  };
}

/** Best single URL at least `minWidth` wide (for CSS backgrounds). */
export function optimizedImageUrl(src: string, minWidth = 1200): string {
  const { dir, file } = split(src);
  const v = VARIANTS[file];
  if (!v) return src;
  const w = v.widths.find((x) => x >= minWidth) ?? v.widths[v.widths.length - 1];
  return variantUrl(dir, file, w);
}

/** Renders from the site's own Prehistoric World (see docs/ASSET_PIPELINE.md). */
export const SITE_IMAGES = {
  homeHero: { large: publicAsset('images/site/home-hero-1920.webp'), small: publicAsset('images/site/home-hero-1200.webp') },
  worldHero: { large: publicAsset('images/site/world-hero-1920.webp'), small: publicAsset('images/site/world-hero-1200.webp') },
  forest: publicAsset('images/site/forest-1600.webp'),
  river: publicAsset('images/site/river-1600.webp'),
};

export interface ImageCredit {
  title: string;
  description?: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  changes?: string;
}

const CREDITS = credits as Record<string, ImageCredit>;

/** Attribution for a licensed dataset image (see src/data/imageCredits.json), if any. */
export function imageCredit(src: string): ImageCredit | undefined {
  return CREDITS[split(src).file];
}

export function allImageCredits(): { file: string; credit: ImageCredit }[] {
  return Object.entries(CREDITS).map(([file, credit]) => ({ file, credit }));
}
