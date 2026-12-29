/**
 * Typed access to the existing dinosaur dataset (src/data/dinosaurs.json).
 * This module never copies or rewrites records: it only adds derived,
 * presentation-level fields (slug, parsed measurements, 3D model config).
 */
import dinosaurData from '../data/dinosaurs.json';
import modelRegistry from '../data/dinosaurModels.json';
import { publicAsset } from './assets';
import { Measurement, parseMeasurement, toMetres, toKilograms } from './measurements';

/** Shape of a record in dinosaurs.json (unchanged). */
export interface DinoInfo {
  name: string;
  period: string;
  diet: string;
  height: string;
  /** Body length, when the source gives it (most estimates are lengths, not heights). */
  length?: string;
  weight: string;
  description: string;
  image: string;
  habitat?: string;
  speed?: string;
  discovery?: string;
  funFacts?: string[];
  /** Published reference the record was compiled from. */
  source?: { title: string; url: string };
}

export interface ModelCredit {
  title: string;
  author: string;
  license: string;
  source: string;
}

export interface DinosaurModelConfig {
  dinosaurId: string;
  modelPath: string;
  /** Clips the GLB is known to contain. The viewer still detects clips at runtime. */
  availableAnimations: string[];
  hasSkeleton: boolean;
  skeletonModelPath?: string;
  /** Extra rotation (radians) if a model's forward axis is not +Z. */
  yawOffset: number;
  credit?: ModelCredit;
}

export interface Dinosaur extends DinoInfo {
  slug: string;
  imageUrl: string;
  heightM: Measurement;
  lengthM: Measurement;
  weightM: Measurement;
  speedM: Measurement;
  model: DinosaurModelConfig | null;
}

/** Geological order, oldest first. Used for sorting and timelines. */
export const PERIOD_ORDER = [
  'Late Triassic',
  'Early Jurassic',
  'Middle Jurassic',
  'Late Jurassic',
  'Early Cretaceous',
  'Late Cretaceous',
];

export function periodRank(period: string): number {
  const i = PERIOD_ORDER.indexOf(period);
  return i === -1 ? PERIOD_ORDER.length : i;
}

export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type RawModel = Omit<DinosaurModelConfig, 'dinosaurId'>;
const models = (modelRegistry as { models: Record<string, RawModel> }).models;

function modelFor(slug: string): DinosaurModelConfig | null {
  const raw = models[slug];
  if (!raw) return null;
  return {
    dinosaurId: slug,
    ...raw,
    modelPath: publicAsset(raw.modelPath),
    skeletonModelPath: raw.skeletonModelPath ? publicAsset(raw.skeletonModelPath) : undefined,
  };
}

const ALL: Dinosaur[] = (dinosaurData.dinosaurs as DinoInfo[]).map((d) => {
  const slug = toSlug(d.name);
  return {
    ...d,
    slug,
    imageUrl: publicAsset(d.image),
    heightM: parseMeasurement(d.height),
    lengthM: parseMeasurement(d.length),
    weightM: parseMeasurement(d.weight),
    speedM: parseMeasurement(d.speed),
    model: modelFor(slug),
  };
});

const BY_SLUG = new Map(ALL.map((d) => [d.slug, d]));

export function getAllDinosaurs(): Dinosaur[] {
  return ALL;
}

export function getDinosaur(slug: string | undefined): Dinosaur | undefined {
  return slug ? BY_SLUG.get(slug) : undefined;
}

export function getModelledDinosaurs(): Dinosaur[] {
  return ALL.filter((d) => d.model);
}

export function heightInMetres(d: Dinosaur): number | null {
  return toMetres(d.heightM);
}

export function lengthInMetres(d: Dinosaur): number | null {
  return toMetres(d.lengthM);
}

/**
 * The size figure to show in compact places: height when the dataset has a
 * usable one, otherwise the documented length. Never invents a value.
 */
export function sizeStat(d: DinoInfo): { label: 'Height' | 'Length'; value: string } {
  if (d.length && toMetres(parseMeasurement(d.height)) == null) return { label: 'Length', value: d.length };
  return { label: 'Height', value: d.height };
}

export function weightInKg(d: Dinosaur): number | null {
  return toKilograms(d.weightM);
}

/** Related dinosaurs scored on shared period and diet (dataset-derived only). */
export function getRelatedDinosaurs(d: Dinosaur, limit = 4): Dinosaur[] {
  return ALL.filter((o) => o.slug !== d.slug)
    .map((o) => ({
      o,
      score:
        (o.period === d.period ? 3 : 0) +
        (o.diet === d.diet ? 2 : 0) +
        (Math.abs(periodRank(o.period) - periodRank(d.period)) === 1 ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.o.name.localeCompare(b.o.name))
    .slice(0, limit)
    .map((x) => x.o);
}

/** Deterministic "featured dinosaur" that changes daily. Prefers dinosaurs with a 3D model. */
export function getFeaturedDinosaur(date = new Date()): Dinosaur {
  const pool = getModelledDinosaurs().length ? getModelledDinosaurs() : ALL;
  const day = Math.floor(date.getTime() / 86_400_000);
  return pool[day % pool.length];
}

export interface DatasetStats {
  total: number;
  periods: { period: string; count: number }[];
  diets: { diet: string; count: number }[];
  withModels: number;
}

export function getDatasetStats(): DatasetStats {
  const count = (key: 'period' | 'diet') => {
    const m = new Map<string, number>();
    ALL.forEach((d) => m.set(d[key], (m.get(d[key]) ?? 0) + 1));
    return Array.from(m.entries());
  };
  return {
    total: ALL.length,
    periods: count('period')
      .map(([period, c]) => ({ period, count: c }))
      .sort((a, b) => periodRank(a.period) - periodRank(b.period)),
    diets: count('diet')
      .map(([diet, c]) => ({ diet, count: c }))
      .sort((a, b) => b.count - a.count),
    withModels: ALL.filter((d) => d.model).length,
  };
}

export type SortKey = 'name-asc' | 'name-desc' | 'height-desc' | 'height-asc' | 'weight-desc' | 'weight-asc' | 'period-asc' | 'period-desc';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
  { value: 'period-asc', label: 'Period (oldest first)' },
  { value: 'period-desc', label: 'Period (youngest first)' },
  { value: 'height-desc', label: 'Height (tallest first)' },
  { value: 'height-asc', label: 'Height (shortest first)' },
  { value: 'weight-desc', label: 'Weight (heaviest first)' },
  { value: 'weight-asc', label: 'Weight (lightest first)' },
];

/** Sort without mutating; entries with unavailable values always go last. */
export function sortDinosaurs(list: Dinosaur[], key: SortKey): Dinosaur[] {
  const byNumber = (get: (d: Dinosaur) => number | null, dir: 1 | -1) => (a: Dinosaur, b: Dinosaur) => {
    const va = get(a);
    const vb = get(b);
    if (va == null && vb == null) return a.name.localeCompare(b.name);
    if (va == null) return 1;
    if (vb == null) return -1;
    return (va - vb) * dir || a.name.localeCompare(b.name);
  };
  const copy = [...list];
  switch (key) {
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return copy.sort((a, b) => b.name.localeCompare(a.name));
    case 'height-desc':
      return copy.sort(byNumber(heightInMetres, -1));
    case 'height-asc':
      return copy.sort(byNumber(heightInMetres, 1));
    case 'weight-desc':
      return copy.sort(byNumber(weightInKg, -1));
    case 'weight-asc':
      return copy.sort(byNumber(weightInKg, 1));
    case 'period-asc':
      return copy.sort((a, b) => periodRank(a.period) - periodRank(b.period) || a.name.localeCompare(b.name));
    case 'period-desc':
      return copy.sort((a, b) => periodRank(b.period) - periodRank(a.period) || a.name.localeCompare(b.name));
    default:
      return copy;
  }
}
