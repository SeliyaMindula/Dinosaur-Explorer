/**
 * Search and social metadata for every route, built only from the dataset.
 *
 * Used in two places so they never disagree:
 * - in the browser, by usePageMeta(), which updates <head> on navigation;
 * - at build time, by scripts/postbuild.js, which writes a static HTML file
 *   per route (title, description, canonical, Open Graph, JSON-LD) and the
 *   sitemap, so crawlers and link previews get correct tags without JS.
 */
import { Dinosaur, getAllDinosaurs, getDatasetStats, getModelledDinosaurs, sizeStat } from '../lib/dinosaurs';

export const SITE = {
  name: 'Dinosaur Explorer',
  /** Canonical origin + base path, without a trailing slash. */
  url: 'https://seliyamindula.github.io/Dinosaur-Explorer',
  origin: 'https://seliyamindula.github.io',
  locale: 'en_US',
  /** Social preview image (1200×630), relative to public/. */
  image: 'og-image.jpg',
  imageAlt: 'A misty prehistoric conifer forest beside a river, from the Dinosaur Explorer 3D world',
};

export interface PageMeta {
  /** Route path relative to the site root, e.g. "/" or "/dinosaurs/triceratops/". */
  path: string;
  title: string;
  description: string;
  /** Absolute image URL for link previews. */
  image: string;
  imageAlt: string;
  type: 'website' | 'article';
  jsonLd: Record<string, unknown>[];
  noindex?: boolean;
  /** Above-the-fold images to preload from the static HTML (paths relative to public/). */
  preload?: { href: string; media?: string }[];
}

export function absoluteUrl(path: string): string {
  return SITE.url + (path.startsWith('/') ? path : '/' + path);
}

function imageUrl(publicPath: string): string {
  // Dataset paths already include the base path ("/Dinosaur-Explorer/images/...").
  return publicPath.startsWith('/Dinosaur-Explorer/') ? SITE.origin + publicPath : absoluteUrl(publicPath);
}

const DEFAULT_IMAGE = () => absoluteUrl('/' + SITE.image);

/** Trims to at most `max` characters on a word boundary. */
export function clip(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
}

function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function dinosaurPath(d: Pick<Dinosaur, 'slug'>): string {
  return `/dinosaurs/${d.slug}/`;
}

export function homeMeta(): PageMeta {
  const stats = getDatasetStats();
  return {
    path: '/',
    title: 'Dinosaur Explorer: Dinosaur Encyclopedia, 3D Models & Prehistoric World',
    preload: [
      { href: 'images/site/home-hero-1200.webp', media: '(max-width: 899.95px)' },
      { href: 'images/site/home-hero-1920.webp', media: '(min-width: 900px)' },
    ],
    description: clip(
      `Explore ${stats.total} dinosaurs and prehistoric reptiles: facts, sizes, diets and periods, interactive 3D models, side-by-side comparisons and a first-person prehistoric forest.`
    ),
    image: DEFAULT_IMAGE(),
    imageAlt: SITE.imageAlt,
    type: 'website',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE.name,
        url: absoluteUrl('/'),
        inLanguage: 'en',
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: absoluteUrl('/encyclopedia/') + '?q={search_term_string}' },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function encyclopediaMeta(): PageMeta {
  const all = getAllDinosaurs();
  return {
    path: '/encyclopedia/',
    title: `Dinosaur Encyclopedia: ${all.length} Dinosaurs & Prehistoric Reptiles | ${SITE.name}`,
    description: clip(
      `Browse ${all.length} prehistoric animals from the Triassic to the Cretaceous. Search and filter by diet, period and size, and open profiles with facts and 3D models.`
    ),
    image: DEFAULT_IMAGE(),
    imageAlt: SITE.imageAlt,
    type: 'website',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Dinosaur Encyclopedia',
        url: absoluteUrl('/encyclopedia/'),
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: all.length,
          itemListElement: all.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.name, url: absoluteUrl(dinosaurPath(d)) })),
        },
      },
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Encyclopedia', path: '/encyclopedia/' },
      ]),
    ],
  };
}

export function dinosaurMeta(d: Dinosaur): PageMeta {
  const path = dinosaurPath(d);
  const size = sizeStat(d);
  const facts = [`${size.label}: ${size.value}`, `weight: ${d.weight}`].join(', ');
  const where = d.habitat ? `, found in ${d.habitat}` : '';
  const diet = d.diet.toLowerCase();
  const lead = `${d.name}: ${/^[aeiou]/.test(diet) ? 'an' : 'a'} ${diet} from the ${d.period}${where}. ${facts}.`;
  return {
    path,
    title: `${d.name}: Facts, Size, Diet & ${d.model ? '3D Model' : 'Period'} | ${SITE.name}`,
    description: clip(`${lead} ${d.description}`),
    image: imageUrl(d.image),
    imageAlt: d.name,
    type: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `${d.name} facts`,
        url: absoluteUrl(path),
        description: clip(d.description, 300),
        primaryImageOfPage: imageUrl(d.image),
        about: { '@type': 'Thing', name: d.name, description: clip(d.description, 300) },
        isPartOf: { '@type': 'WebSite', name: SITE.name, url: absoluteUrl('/') },
      },
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Encyclopedia', path: '/encyclopedia/' },
        { name: d.name, path },
      ]),
    ],
  };
}

export function compareMeta(): PageMeta {
  return {
    path: '/compare/',
    title: `Compare Dinosaurs: Size, Weight & Speed Side by Side | ${SITE.name}`,
    description: clip('Put up to four dinosaurs side by side and compare their period, diet, height, weight and top speed, with a to-scale size chart.'),
    image: DEFAULT_IMAGE(),
    imageAlt: SITE.imageAlt,
    type: 'website',
    jsonLd: [
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Compare', path: '/compare/' },
      ]),
    ],
  };
}

export function aboutMeta(): PageMeta {
  return {
    path: '/about/',
    title: `About & Credits | ${SITE.name}`,
    description: clip('How Dinosaur Explorer works: where the dinosaur data comes from, how measurements are estimated, and credits for the 3D models, textures and sky.'),
    image: DEFAULT_IMAGE(),
    imageAlt: SITE.imageAlt,
    type: 'website',
    jsonLd: [
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'About', path: '/about/' },
      ]),
    ],
  };
}

export function worldMeta(): PageMeta {
  const names = getModelledDinosaurs().map((d) => d.name);
  return {
    path: '/world/',
    title: `Prehistoric World: Explore a 3D Dinosaur Forest in Your Browser | ${SITE.name}`,
    description: clip(
      `Walk through a misty prehistoric forest in first person and discover ${names.length} animated dinosaurs, including ${names.slice(0, 3).join(', ')}. Works with keyboard, mouse and touch.`
    ),
    image: absoluteUrl('/images/site/world-hero.jpg'),
    imageAlt: 'First-person view of the Prehistoric World: tall conifers and ferns beside a river',
    type: 'website',
    jsonLd: [
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Prehistoric World', path: '/world/' },
      ]),
    ],
  };
}

export function notFoundMeta(): PageMeta {
  return {
    path: '/404/',
    title: `Page not found | ${SITE.name}`,
    description: 'This page does not exist. Browse the dinosaur encyclopedia instead.',
    image: DEFAULT_IMAGE(),
    imageAlt: SITE.imageAlt,
    type: 'website',
    jsonLd: [],
    noindex: true,
  };
}

/** Every indexable route, used for prerendering and the sitemap. */
export function allPages(): PageMeta[] {
  return [homeMeta(), encyclopediaMeta(), ...getAllDinosaurs().map(dinosaurMeta), compareMeta(), aboutMeta(), worldMeta()];
}
