import { DinosaurBrain, BrainConfig } from './behaviour/DinosaurBrain';
import { generateScatter, heightAt, HABITATS, mulberry32, ObstacleGrid, PLAY_RADIUS, resolveCollisions, riverDistance, SCATTER_DENSITY, spawnNear, yawTowards, RIVER_HALF_WIDTH } from './worldConfig';
import { getDinosaur } from '../../lib/dinosaurs';
import { clipLabel } from '../shared/modelUtils';

const base: BrainConfig = { home: { x: 0, z: 0 }, radius: 20, walkSpeed: 2, runSpeed: 6, detectRadius: 10, temperament: 'placid', keepDistance: 5 };

function run(brain: DinosaurBrain, seconds: number, self: { x: number; z: number }, player: { x: number; z: number } | null) {
  let out = brain.update(0, self, player);
  const states = new Set<string>();
  for (let t = 0; t < seconds; t += 0.1) {
    out = brain.update(0.1, self, player);
    states.add(out.state);
    if (out.target && out.speed > 0) {
      const dx = out.target.x - self.x;
      const dz = out.target.z - self.z;
      const d = Math.hypot(dx, dz) || 1;
      const step = Math.min(out.speed * 0.1, d);
      self.x += (dx / d) * step;
      self.z += (dz / d) * step;
    }
  }
  return { out, states };
}

describe('DinosaurBrain', () => {
  test('wanders between idle and walking and stays near its habitat', () => {
    const brain = new DinosaurBrain(base, mulberry32(1));
    const self = { x: 0, z: 0 };
    const { states } = run(brain, 120, self, null);
    expect(states.has('idle')).toBe(true);
    expect(states.has('walking')).toBe(true);
    expect(Math.hypot(self.x, self.z)).toBeLessThan(base.radius * 1.5 + 1);
  });

  test('is deterministic for a given seed', () => {
    const a = new DinosaurBrain(base, mulberry32(42));
    const b = new DinosaurBrain(base, mulberry32(42));
    const sa = { x: 0, z: 0 };
    const sb = { x: 0, z: 0 };
    run(a, 30, sa, null);
    run(b, 30, sb, null);
    expect(sa).toEqual(sb);
  });

  test('skittish animals run away from a nearby player', () => {
    const brain = new DinosaurBrain({ ...base, temperament: 'skittish' }, mulberry32(3));
    const self = { x: 0, z: 0 };
    const out = brain.update(0.1, self, { x: 3, z: 0 });
    expect(out.state).toBe('running');
    expect(out.target!.x).toBeLessThan(self.x);
    expect(out.speed).toBe(base.runSpeed);
  });

  test('predators investigate, approach to keep-distance, then roar', () => {
    const brain = new DinosaurBrain({ ...base, temperament: 'predator' }, mulberry32(5));
    const self = { x: 0, z: 0 };
    const player = { x: 9, z: 0 };
    const first = brain.update(0.1, self, player);
    expect(first.state).toBe('investigating');
    const { states } = run(brain, 6, self, player);
    expect(states.has('roaring')).toBe(true);
    expect(Math.hypot(player.x - self.x, player.z - self.z)).toBeGreaterThanOrEqual(base.keepDistance - 0.5);
  });

  test('ignores the player when none is provided (e.g. during inspection)', () => {
    const brain = new DinosaurBrain({ ...base, temperament: 'skittish' }, mulberry32(9));
    const out = brain.update(0.1, { x: 0, z: 0 }, null);
    expect(out.state).not.toBe('running');
  });
});

describe('world config', () => {
  test('every habitat refers to a real dinosaur with a model, inside the play area', () => {
    HABITATS.forEach((h) => {
      const d = getDinosaur(h.slug);
      expect(d?.model).toBeTruthy();
      expect(Math.hypot(h.center.x, h.center.z) + h.radius).toBeLessThan(PLAY_RADIUS);
    });
  });

  test('scatter is deterministic and keeps trees out of the river', () => {
    const a = generateScatter(SCATTER_DENSITY.low, 7);
    const b = generateScatter(SCATTER_DENSITY.low, 7);
    expect(a).toEqual(b);
    a.filter((s) => s.kind === 'conifer').forEach((t) => expect(riverDistance(t.x, t.z)).toBeGreaterThan(RIVER_HALF_WIDTH));
  });

  test('scatter heights match the terrain', () => {
    generateScatter(SCATTER_DENSITY.low).slice(0, 50).forEach((s) => expect(s.y).toBeCloseTo(heightAt(s.x, s.z)));
  });

  test('collisions push circles apart and clamp to the play area', () => {
    const grid = new ObstacleGrid();
    grid.add({ x: 0, z: 0, radius: 1 });
    const p = resolveCollisions({ x: 0.5, z: 0 }, 0.5, grid);
    expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(1.49);
    const far = resolveCollisions({ x: 1000, z: 0 }, 0.5, grid);
    expect(far.x).toBeCloseTo(PLAY_RADIUS);
  });

  test('focus spawn faces the habitat', () => {
    const h = HABITATS[0];
    const s = spawnNear(h.slug);
    expect(s.yaw).toBeCloseTo(yawTowards(s.position, h.center));
    expect(Math.hypot(s.position.x - h.center.x, s.position.z - h.center.z)).toBeGreaterThan(h.radius);
  });
});

describe('clip labels', () => {
  test('strips exporter prefixes', () => {
    expect(clipLabel('Armature|TRex_Walk')).toBe('Walk');
    expect(clipLabel('Armature|Stegosaurus_Death')).toBe('Death');
    expect(clipLabel('Idle')).toBe('Idle');
  });
});
