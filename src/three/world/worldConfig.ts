/**
 * Prehistoric Forest – world definition.
 *
 * Pure TypeScript (no three.js imports) so it can be unit-tested and imported
 * by 2D pages (e.g. "Find in the Prehistoric World") without pulling the 3D
 * bundle. Terrain height, the river, vegetation scatter and habitats are all
 * deterministic so collision data always matches what is rendered.
 */

export interface Vec2 {
  x: number;
  z: number;
}

// ---------------------------------------------------------------------------
// Dimensions
// ---------------------------------------------------------------------------
export const TERRAIN_SIZE = 460;
/** Radius the player and animals can move within. */
export const PLAY_RADIUS = 138;
/** Beyond this radius the terrain rises into mountains. */
export const MOUNTAIN_START = 128;
export const WATER_LEVEL = -1.3;
export const PLAYER_EYE_HEIGHT = 1.7;
export const PLAYER_RADIUS = 0.45;
export const PLAYER_SPAWN: Vec2 = { x: 0, z: -28 };

// ---------------------------------------------------------------------------
// Terrain
// ---------------------------------------------------------------------------
/** Centre line of the river as a function of x. */
export function riverCenterZ(x: number): number {
  return 26 * Math.sin(x * 0.019) + 8 * Math.sin(x * 0.051 + 1.3) + 12;
}

/** Approximate distance from a point to the river centre line. */
export function riverDistance(x: number, z: number): number {
  // Vertical distance scaled by the curve's slope gives a good-enough perpendicular distance.
  const dzdx = 26 * 0.019 * Math.cos(x * 0.019) + 8 * 0.051 * Math.cos(x * 0.051 + 1.3);
  return Math.abs(z - riverCenterZ(x)) / Math.sqrt(1 + dzdx * dzdx);
}

export const RIVER_HALF_WIDTH = 7;
const RIVER_BANK = 9;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Terrain height in metres at a world position. */
export function heightAt(x: number, z: number): number {
  // Rolling forest floor.
  let h =
    2.4 * Math.sin(x * 0.031) * Math.cos(z * 0.027) +
    1.3 * Math.sin(x * 0.073 + z * 0.049 + 0.7) +
    0.55 * Math.sin(x * 0.17 - z * 0.13) * Math.cos(z * 0.11) +
    0.25 * Math.sin(x * 0.41 + 1.1) * Math.sin(z * 0.37);

  // River channel carved into the floor.
  const d = riverDistance(x, z);
  const channel = 1 - smoothstep(RIVER_HALF_WIDTH * 0.4, RIVER_HALF_WIDTH + RIVER_BANK, d);
  h = h * (1 - channel) + (WATER_LEVEL - 1.6) * channel;

  // Mountains ringing the valley.
  const r = Math.sqrt(x * x + z * z);
  if (r > MOUNTAIN_START) {
    const t = r - MOUNTAIN_START;
    const ridge = 0.6 + 0.4 * Math.sin(Math.atan2(z, x) * 7 + 0.5) * Math.sin(Math.atan2(z, x) * 3);
    h += Math.pow(t, 1.45) * 0.55 * ridge + t * 0.12;
  }
  return h;
}

/** Surface the player stands on (never below the shallow river bed's wading depth). */
export function groundHeight(x: number, z: number): number {
  return Math.max(heightAt(x, z), WATER_LEVEL - 0.9);
}

export function isInWater(x: number, z: number): boolean {
  return heightAt(x, z) < WATER_LEVEL - 0.15;
}

// ---------------------------------------------------------------------------
// Deterministic random numbers
// ---------------------------------------------------------------------------
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Habitats and residents
// ---------------------------------------------------------------------------
export type Temperament = 'predator' | 'skittish' | 'placid';

export interface Habitat {
  /** Dinosaur slug (must exist in dinosaurs.json and have a model). */
  slug: string;
  center: Vec2;
  radius: number;
  count: number;
  temperament: Temperament;
  /** Movement speeds in m/s (gameplay values, scaled down from dataset top speeds). */
  walkSpeed: number;
  runSpeed: number;
  detectRadius: number;
  /** Fallback height (m) if the dataset value cannot be parsed. */
  fallbackHeight: number;
  /** Approximate body collision radius as a fraction of height. */
  bodyRadiusFactor: number;
}

export const HABITATS: Habitat[] = [
  { slug: 'parasaurolophus', center: { x: -6, z: 34 }, radius: 30, count: 3, temperament: 'skittish', walkSpeed: 1.6, runSpeed: 6.5, detectRadius: 16, fallbackHeight: 4.8, bodyRadiusFactor: 0.28 },
  { slug: 'triceratops', center: { x: 52, z: 58 }, radius: 26, count: 2, temperament: 'placid', walkSpeed: 1.3, runSpeed: 4.2, detectRadius: 12, fallbackHeight: 3, bodyRadiusFactor: 0.6 },
  { slug: 'stegosaurus', center: { x: -62, z: 44 }, radius: 24, count: 2, temperament: 'placid', walkSpeed: 1.1, runSpeed: 3.4, detectRadius: 11, fallbackHeight: 4.2, bodyRadiusFactor: 0.45 },
  { slug: 'apatosaurus', center: { x: 88, z: -6 }, radius: 26, count: 1, temperament: 'placid', walkSpeed: 1.2, runSpeed: 2.6, detectRadius: 14, fallbackHeight: 7, bodyRadiusFactor: 0.35 },
  { slug: 'velociraptor', center: { x: -58, z: -62 }, radius: 22, count: 3, temperament: 'predator', walkSpeed: 2.2, runSpeed: 8, detectRadius: 18, fallbackHeight: 0.6, bodyRadiusFactor: 0.8 },
  { slug: 'tyrannosaurus-rex', center: { x: 58, z: -70 }, radius: 28, count: 1, temperament: 'predator', walkSpeed: 1.8, runSpeed: 5.5, detectRadius: 28, fallbackHeight: 6, bodyRadiusFactor: 0.3 },
];

export function isWorldResident(slug: string): boolean {
  return HABITATS.some((h) => h.slug === slug);
}

export function habitatFor(slug: string): Habitat | undefined {
  return HABITATS.find((h) => h.slug === slug);
}

/** Spawn point near a habitat edge, facing its centre (used by ?focus=slug). */
export function spawnNear(slug: string): { position: Vec2; yaw: number } {
  const h = habitatFor(slug);
  if (!h) return { position: PLAYER_SPAWN, yaw: Math.PI };
  // Approach from the side facing the valley centre.
  const angle = Math.atan2(-h.center.z, -h.center.x);
  const dist = h.radius + 10;
  const position = { x: h.center.x + Math.cos(angle) * dist, z: h.center.z + Math.sin(angle) * dist };
  return { position, yaw: yawTowards(position, h.center) };
}

/** Yaw (radians, rotation about +Y) that makes -Z face from `from` toward `to`. */
export function yawTowards(from: Vec2, to: Vec2): number {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

// ---------------------------------------------------------------------------
// Vegetation and rocks
// ---------------------------------------------------------------------------
export type ScatterKind = 'conifer' | 'fern' | 'shrub' | 'rocks' | 'boulder' | 'stump' | 'log';

export interface ScatterItem {
  kind: ScatterKind;
  x: number;
  z: number;
  y: number;
  /** Uniform scale. For conifers this is the tree height in metres. */
  scale: number;
  rotation: number;
  /** Collision radius in metres (0 = walk-through). */
  radius: number;
  /** Extra collision circles for elongated props (fallen logs). */
  colliders?: Circle[];
}

export type ScatterCounts = Record<ScatterKind, number>;

/**
 * Instance counts per quality level. Ferns and shrubs are only drawn near
 * the player (see NearbyInstances), so their pool can be large.
 */
export const SCATTER_DENSITY: Record<'low' | 'medium' | 'high', ScatterCounts> = {
  low: { conifer: 420, fern: 6000, shrub: 200, rocks: 70, boulder: 30, stump: 40, log: 40 },
  medium: { conifer: 650, fern: 10000, shrub: 400, rocks: 100, boulder: 40, stump: 60, log: 60 },
  high: { conifer: 900, fern: 15000, shrub: 700, rocks: 130, boulder: 50, stump: 80, log: 80 },
};

/** Conifer height range (m): mature Mesozoic conifer forest, comparable to modern firs. */
export const CONIFER_HEIGHT = { min: 16, max: 34 };

function inHabitatClearing(x: number, z: number, margin: number): boolean {
  return HABITATS.some((h) => {
    const dx = x - h.center.x;
    const dz = z - h.center.z;
    return dx * dx + dz * dz < (h.radius * margin) ** 2;
  });
}

/**
 * Deterministic scatter. Trees avoid the river, the spawn clearing and the
 * core of each habitat so animals have room to roam.
 */
export function generateScatter(counts: ScatterCounts, seed = 1337): ScatterItem[] {
  const rand = mulberry32(seed);
  const items: ScatterItem[] = [];
  const place = (kind: ScatterKind, n: number, accept: (x: number, z: number) => boolean, make: (x: number, z: number) => Omit<ScatterItem, 'kind' | 'x' | 'z' | 'y'>) => {
    let placed = 0;
    let attempts = 0;
    while (placed < n && attempts < n * 30) {
      attempts++;
      const r = Math.sqrt(rand()) * (PLAY_RADIUS + 22);
      const a = rand() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!accept(x, z)) continue;
      const extra = make(x, z);
      items.push({ kind, x, z, y: heightAt(x, z), ...extra });
      placed++;
    }
  };
  // Above the waterline (low ground can flood beyond the channel) and away from the river.
  const dry = (x: number, z: number, bank: number) => riverDistance(x, z) > RIVER_HALF_WIDTH + bank && heightAt(x, z) > WATER_LEVEL + 0.12;
  const awayFromSpawn = (x: number, z: number, d: number) => (x - PLAYER_SPAWN.x) ** 2 + (z - PLAYER_SPAWN.z) ** 2 > d * d;
  const rot = () => rand() * Math.PI * 2;

  place('conifer', counts.conifer, (x, z) => dry(x, z, 6) && awayFromSpawn(x, z, 9) && !inHabitatClearing(x, z, 0.75), () => {
    const scale = CONIFER_HEIGHT.min + rand() * (CONIFER_HEIGHT.max - CONIFER_HEIGHT.min);
    return { scale, rotation: rot(), radius: 0.2 + scale * 0.013 };
  });
  place('fern', counts.fern, (x, z) => dry(x, z, 1.5) && awayFromSpawn(x, z, 2.5), () => ({ scale: 1.3 + rand() * 1.5, rotation: rot(), radius: 0 }));
  place('shrub', counts.shrub, (x, z) => dry(x, z, 2) && !inHabitatClearing(x, z, 0.4), () => ({ scale: 2.2 + rand() * 2.6, rotation: rot(), radius: 0 }));
  place('rocks', counts.rocks, (x, z) => dry(x, z, 1) && awayFromSpawn(x, z, 12) && !inHabitatClearing(x, z, 0.5), () => {
    // One mossy rock (about 2.2 m across at scale 1).
    const scale = 0.6 + rand() * 1.0;
    return { scale, rotation: rot(), radius: 1.15 * scale };
  });
  place('boulder', counts.boulder, (x, z) => dry(x, z, 2) && awayFromSpawn(x, z, 12) && !inHabitatClearing(x, z, 0.6), (x, z) => {
    // The boulder is elongated along its local X axis (2.5 x 1.2 m at scale 1).
    const scale = 1.1 + rand() * 1.9;
    const rotation = rot();
    const colliders: Circle[] = [-0.72, 0, 0.72].map((d) => ({ x: x + Math.cos(rotation) * d * scale, z: z - Math.sin(rotation) * d * scale, radius: 0.6 * scale }));
    return { scale, rotation, radius: 0, colliders };
  });
  place('stump', counts.stump, (x, z) => dry(x, z, 2) && awayFromSpawn(x, z, 8) && !inHabitatClearing(x, z, 0.5), () => {
    const scale = 1 + rand() * 0.7;
    return { scale, rotation: rot(), radius: 0.78 * scale };
  });
  place('log', counts.log, (x, z) => dry(x, z, 2) && awayFromSpawn(x, z, 10) && !inHabitatClearing(x, z, 0.6), (x, z) => {
    const scale = 2.4 + rand() * 1.8;
    const rotation = rot();
    // The log model lies along its local X axis (3.05 m long at scale 1).
    const half = 1.45 * scale;
    const colliders: Circle[] = [];
    for (let k = -2; k <= 2; k++) {
      const d = (k / 2) * half;
      colliders.push({ x: x + Math.cos(rotation) * d, z: z - Math.sin(rotation) * d, radius: 0.16 * scale });
    }
    return { scale, rotation, radius: 0, colliders };
  });
  return items;
}

// ---------------------------------------------------------------------------
// Collision
// ---------------------------------------------------------------------------
export interface Circle {
  x: number;
  z: number;
  radius: number;
}

/** Uniform spatial hash for static circular obstacles. */
export class ObstacleGrid {
  private cells = new Map<string, Circle[]>();
  constructor(private cellSize = 8) {}

  private key(cx: number, cz: number) {
    return `${cx},${cz}`;
  }

  add(c: Circle) {
    const minX = Math.floor((c.x - c.radius) / this.cellSize);
    const maxX = Math.floor((c.x + c.radius) / this.cellSize);
    const minZ = Math.floor((c.z - c.radius) / this.cellSize);
    const maxZ = Math.floor((c.z + c.radius) / this.cellSize);
    for (let i = minX; i <= maxX; i++)
      for (let j = minZ; j <= maxZ; j++) {
        const k = this.key(i, j);
        const list = this.cells.get(k);
        if (list) list.push(c);
        else this.cells.set(k, [c]);
      }
  }

  query(x: number, z: number, radius: number, out: Circle[] = []): Circle[] {
    out.length = 0;
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minZ = Math.floor((z - radius) / this.cellSize);
    const maxZ = Math.floor((z + radius) / this.cellSize);
    for (let i = minX; i <= maxX; i++)
      for (let j = minZ; j <= maxZ; j++) {
        const list = this.cells.get(this.key(i, j));
        if (list) for (const c of list) if (!out.includes(c)) out.push(c);
      }
    return out;
  }

  static fromScatter(items: ScatterItem[]): ObstacleGrid {
    const g = new ObstacleGrid();
    items.forEach((it) => {
      if (it.radius > 0) g.add({ x: it.x, z: it.z, radius: it.radius });
      it.colliders?.forEach((c) => g.add(c));
    });
    return g;
  }
}

const scratch: Circle[] = [];

/**
 * Pushes a moving circle out of nearby static obstacles and extra circles.
 * Mutates and returns `pos`.
 */
export function resolveCollisions(pos: Vec2, radius: number, grid: ObstacleGrid, extra: Circle[] = []): Vec2 {
  for (let iter = 0; iter < 2; iter++) {
    const nearby = grid.query(pos.x, pos.z, radius + 4, scratch);
    for (const list of [nearby, extra]) {
      for (const c of list) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const min = radius + c.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 1e-4;
          const push = min - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
    }
  }
  return clampToPlayArea(pos);
}

export function clampToPlayArea(pos: Vec2, limit = PLAY_RADIUS): Vec2 {
  const r = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  if (r > limit) {
    pos.x *= limit / r;
    pos.z *= limit / r;
  }
  return pos;
}
