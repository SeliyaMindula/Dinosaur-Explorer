import { allPages, dinosaurMeta, SITE, clip } from './meta';
import { getAllDinosaurs } from '../lib/dinosaurs';
import { legacyHashToPath } from '../lib/legacyUrls';
import { responsiveImage, optimizedImageUrl } from '../lib/images';

describe('SEO metadata', () => {
  const pages = allPages();

  test('covers every dinosaur plus the main pages', () => {
    expect(pages.length).toBe(getAllDinosaurs().length + 5);
  });

  test('titles and canonical paths are unique', () => {
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
  });

  test('descriptions fit search snippets and paths end with a slash', () => {
    pages.forEach((p) => {
      expect(p.description.length).toBeGreaterThan(50);
      expect(p.description.length).toBeLessThanOrEqual(160);
      expect(p.path.endsWith('/')).toBe(true);
    });
  });

  test('dinosaur pages use only dataset values', () => {
    const d = getAllDinosaurs().find((x) => x.slug === 'triceratops')!;
    const m = dinosaurMeta(d);
    expect(m.description).toContain(d.period);
    expect(m.description).toContain(d.height);
    expect(m.image).toBe('https://seliyamindula.github.io' + d.image);
    expect(m.path).toBe('/dinosaurs/triceratops/');
  });

  test('images are absolute URLs on the site origin', () => {
    pages.forEach((p) => expect(p.image.startsWith(SITE.origin + '/Dinosaur-Explorer/')).toBe(true));
  });

  test('clip trims on a word boundary', () => {
    expect(clip('one two three four', 12)).toBe('one two…');
    expect(clip('short', 12)).toBe('short');
  });
});

describe('legacy hash URLs', () => {
  test('rewrites #/route to a real path and keeps the query', () => {
    expect(legacyHashToPath('#/dinosaurs/triceratops', '/Dinosaur-Explorer')).toBe('/Dinosaur-Explorer/dinosaurs/triceratops');
    expect(legacyHashToPath('#/encyclopedia?diet=Carnivore', '/Dinosaur-Explorer/')).toBe('/Dinosaur-Explorer/encyclopedia?diet=Carnivore');
  });
  test('leaves in-page anchors alone', () => {
    expect(legacyHashToPath('#main-content', '/Dinosaur-Explorer')).toBeNull();
    expect(legacyHashToPath('', '/Dinosaur-Explorer')).toBeNull();
  });
});

describe('responsive images', () => {
  test('uses WebP variants when they exist and falls back otherwise', () => {
    const r = responsiveImage('/Dinosaur-Explorer/images/Allosaurus.jpg');
    expect(r.srcSet).toContain('/Dinosaur-Explorer/images/opt/Allosaurus-480.webp 480w');
    expect(responsiveImage('/x/unknown.jpg')).toEqual({ src: '/x/unknown.jpg' });
    expect(optimizedImageUrl('/x/unknown.jpg')).toBe('/x/unknown.jpg');
  });
});
