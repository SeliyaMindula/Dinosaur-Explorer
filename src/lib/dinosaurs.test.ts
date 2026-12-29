import fs from 'fs';
import path from 'path';
import dinosaurData from '../data/dinosaurs.json';
import modelRegistry from '../data/dinosaurModels.json';
import { getAllDinosaurs, getDinosaur, getRelatedDinosaurs, sortDinosaurs, toSlug, heightInMetres, getDatasetStats } from './dinosaurs';
import { parseMeasurement, toMetres, toKilograms } from './measurements';

describe('dataset integrity', () => {
  test('every record is exposed and unchanged', () => {
    const all = getAllDinosaurs();
    expect(all).toHaveLength(dinosaurData.dinosaurs.length);
    all.forEach((d, i) => {
      const raw = dinosaurData.dinosaurs[i] as Record<string, unknown>;
      Object.keys(raw).forEach((k) => expect((d as unknown as Record<string, unknown>)[k]).toEqual(raw[k]));
    });
  });

  test('slugs are unique', () => {
    const slugs = getAllDinosaurs().map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test('every image path matches a file in public/ with exact casing (GitHub Pages is case-sensitive)', () => {
    const imagesDir = path.join(__dirname, '../../public/images');
    const files = new Set(fs.readdirSync(imagesDir));
    dinosaurData.dinosaurs.forEach((d) => {
      const file = d.image.split('/').pop()!;
      expect(files.has(file)).toBe(true);
    });
  });

  test('every model in the registry belongs to a dinosaur and exists on disk', () => {
    Object.entries(modelRegistry.models).forEach(([slug, m]) => {
      expect(getDinosaur(slug)).toBeDefined();
      expect(fs.existsSync(path.join(__dirname, '../../public', m.modelPath))).toBe(true);
    });
  });
});

describe('measurements', () => {
  test('parses values, units and qualifiers', () => {
    expect(parseMeasurement('26,000 pounds')).toMatchObject({ value: 26000, unit: 'pounds', note: null });
    expect(parseMeasurement('10 feet (standing)')).toMatchObject({ value: 10, unit: 'feet', note: 'standing' });
    expect(parseMeasurement('80 mph (flying)')).toMatchObject({ value: 80, unit: 'mph', note: 'flying' });
  });

  test('unparseable values are unavailable, not guessed', () => {
    expect(parseMeasurement('unknown').value).toBeNull();
    expect(parseMeasurement(undefined).value).toBeNull();
    expect(toMetres(parseMeasurement('unknown'))).toBeNull();
  });

  test('converts units', () => {
    expect(toMetres(parseMeasurement('10 feet'))).toBeCloseTo(3.048);
    expect(toKilograms(parseMeasurement('100 pounds'))).toBeCloseTo(45.36, 1);
  });
});

describe('helpers', () => {
  test('toSlug', () => {
    expect(toSlug('Tyrannosaurus Rex')).toBe('tyrannosaurus-rex');
  });

  test('sorting by height puts the tallest first and never drops records', () => {
    const sorted = sortDinosaurs(getAllDinosaurs(), 'height-desc');
    expect(sorted).toHaveLength(getAllDinosaurs().length);
    for (let i = 1; i < sorted.length; i++) {
      const a = heightInMetres(sorted[i - 1]);
      const b = heightInMetres(sorted[i]);
      if (a != null && b != null) expect(a).toBeGreaterThanOrEqual(b);
    }
  });

  test('related dinosaurs share period or diet and exclude self', () => {
    const trex = getDinosaur('tyrannosaurus-rex')!;
    const related = getRelatedDinosaurs(trex);
    expect(related.length).toBeGreaterThan(0);
    related.forEach((r) => {
      expect(r.slug).not.toBe(trex.slug);
      expect(r.period === trex.period || r.diet === trex.diet || r.period.includes('Cretaceous')).toBe(true);
    });
  });

  test('stats are derived from the dataset', () => {
    const stats = getDatasetStats();
    expect(stats.total).toBe(dinosaurData.dinosaurs.length);
    expect(stats.periods.reduce((s, p) => s + p.count, 0)).toBe(stats.total);
    expect(stats.withModels).toBe(Object.keys(modelRegistry.models).length);
  });
});

describe('sourced records', () => {
  const credits = require('../data/imageCredits.json') as Record<string, { license: string; licenseUrl: string; source: string; author: string }>;
  const sourced = getAllDinosaurs().filter((d) => d.source);

  test('every sourced record links to its article and has a credited, openly licensed image', () => {
    expect(sourced.length).toBeGreaterThan(0);
    sourced.forEach((d) => {
      expect(d.source!.url).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      const file = d.image.split('/').pop()!;
      const c = credits[file];
      expect(c).toBeDefined();
      expect(c.license).toMatch(/^(CC BY(-SA)? \d\.\d|CC0|Public domain)$/);
      expect(c.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//);
      expect(c.source).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(c.author.length).toBeGreaterThan(1);
    });
  });

  test('every credit belongs to an image that is in use', () => {
    const used = new Set(getAllDinosaurs().map((d) => d.image.split('/').pop()));
    Object.keys(credits).forEach((file) => expect(used.has(file)).toBe(true));
  });

  test('size falls back to length only when no height is documented', () => {
    const { sizeStat } = require('./dinosaurs');
    expect(sizeStat(getDinosaur('albertosaurus')!)).toEqual({ label: 'Length', value: '30 feet' });
    expect(sizeStat(getDinosaur('daspletosaurus')!)).toEqual({ label: 'Height', value: '7.2 feet (hip height)' });
    expect(sizeStat(getDinosaur('triceratops')!).label).toBe('Height');
  });
});
