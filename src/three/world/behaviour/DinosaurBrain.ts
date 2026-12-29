/**
 * Lightweight, deterministic behaviour state machine for world dinosaurs.
 *
 * Independent of rendering: it consumes positions and time, and produces a
 * movement intent (target, speed, look-at) plus a state the renderer maps to
 * animation clips. No three.js dependency.
 *
 *            ┌──────── timer ────────┐
 *   idle ──► walking ──► (arrive) ──► idle
 *    │  ▲                               ▲
 *    │  └──── roaring ◄── investigating ┤   (predator sees player)
 *    └──────────► running ──────────────┘   (skittish flees player)
 *                                            placid: stops and watches player
 */
import { Temperament, Vec2, clampToPlayArea } from '../worldConfig';

export type BehaviourState = 'idle' | 'walking' | 'running' | 'investigating' | 'roaring';

export interface BrainConfig {
  home: Vec2;
  radius: number;
  walkSpeed: number;
  runSpeed: number;
  detectRadius: number;
  temperament: Temperament;
  /** Distance a predator keeps from the player while investigating. */
  keepDistance: number;
}

export interface BrainOutput {
  state: BehaviourState;
  /** Point to move toward, or null to stand still. */
  target: Vec2 | null;
  speed: number;
  /** Point to face while standing still, if any. */
  lookAt: Vec2 | null;
}

const ROAR_DURATION = 2.6;
const ROAR_COOLDOWN = 14;
const INVESTIGATE_DURATION = 9;
const FLEE_DURATION = 4.5;
const ARRIVE_DISTANCE = 1.2;

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export class DinosaurBrain {
  state: BehaviourState = 'idle';
  private timer: number;
  private target: Vec2 | null = null;
  private cooldown = 0;
  private observing = false;

  constructor(readonly config: BrainConfig, private readonly rand: () => number) {
    this.timer = 1 + rand() * 4;
  }

  /** Random reachable point inside the habitat. */
  private randomPointInHabitat(): Vec2 {
    const r = Math.sqrt(this.rand()) * this.config.radius;
    const a = this.rand() * Math.PI * 2;
    return clampToPlayArea({ x: this.config.home.x + Math.cos(a) * r, z: this.config.home.z + Math.sin(a) * r });
  }

  private enter(state: BehaviourState, timer: number, target: Vec2 | null = null) {
    this.state = state;
    this.timer = timer;
    this.target = target;
  }

  private fleeTarget(self: Vec2, player: Vec2): Vec2 {
    const dx = self.x - player.x;
    const dz = self.z - player.z;
    const d = Math.hypot(dx, dz) || 1;
    const run = this.config.radius * 0.9;
    const candidate = { x: self.x + (dx / d) * run, z: self.z + (dz / d) * run };
    // Stay loosely within the habitat: allow 40% overshoot, then pull back toward home.
    const fromHome = dist(candidate, this.config.home);
    const limit = this.config.radius * 1.4;
    if (fromHome > limit) {
      const k = limit / fromHome;
      candidate.x = this.config.home.x + (candidate.x - this.config.home.x) * k;
      candidate.z = this.config.home.z + (candidate.z - this.config.home.z) * k;
    }
    return clampToPlayArea(candidate);
  }

  /**
   * Advances the state machine.
   * @param dt seconds since last update
   * @param self current position of this animal
   * @param player player position, or null if the player should be ignored (e.g. inspecting)
   */
  update(dt: number, self: Vec2, player: Vec2 | null): BrainOutput {
    const c = this.config;
    this.timer -= dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const playerDist = player ? dist(self, player) : Infinity;
    const sees = playerDist < c.detectRadius;

    // --- Reactions to the player -------------------------------------------
    if (player && sees) {
      if (c.temperament === 'skittish' && this.state !== 'running') {
        this.enter('running', FLEE_DURATION, this.fleeTarget(self, player));
      } else if (c.temperament === 'predator' && this.cooldown <= 0 && (this.state === 'idle' || this.state === 'walking')) {
        this.enter('investigating', INVESTIGATE_DURATION);
      } else if (c.temperament === 'placid' && this.state === 'walking' && !this.observing) {
        this.observing = true;
        this.enter('idle', 3 + this.rand() * 3);
      }
    }
    if (!sees) this.observing = false;

    // --- Leash: wandered too far from home ---------------------------------
    if (this.state !== 'running' && this.state !== 'investigating' && dist(self, c.home) > c.radius * 1.5) {
      this.enter('walking', 25, { ...c.home });
    }

    // --- State updates ------------------------------------------------------
    switch (this.state) {
      case 'idle': {
        if (this.timer <= 0) {
          if (c.temperament === 'predator' && this.cooldown <= 0 && this.rand() < 0.15) {
            this.enter('roaring', ROAR_DURATION);
            this.cooldown = ROAR_COOLDOWN;
          } else {
            this.enter('walking', 25, this.randomPointInHabitat());
          }
        }
        const watch = this.observing && player ? { ...player } : null;
        return { state: this.state === 'idle' ? 'idle' : this.state, target: null, speed: 0, lookAt: watch };
      }
      case 'walking': {
        if (!this.target || dist(self, this.target) < ARRIVE_DISTANCE || this.timer <= 0) {
          this.enter('idle', 3 + this.rand() * 6);
          return { state: 'idle', target: null, speed: 0, lookAt: null };
        }
        return { state: 'walking', target: this.target, speed: c.walkSpeed, lookAt: null };
      }
      case 'running': {
        if (!this.target || dist(self, this.target) < ARRIVE_DISTANCE * 2 || this.timer <= 0) {
          this.enter('idle', 2 + this.rand() * 3);
          return { state: 'idle', target: null, speed: 0, lookAt: null };
        }
        return { state: 'running', target: this.target, speed: c.runSpeed, lookAt: null };
      }
      case 'investigating': {
        if (!player || this.timer <= 0 || playerDist > c.detectRadius * 1.6) {
          this.cooldown = ROAR_COOLDOWN * 0.5;
          this.enter('idle', 2 + this.rand() * 3);
          return { state: 'idle', target: null, speed: 0, lookAt: null };
        }
        if (playerDist <= c.keepDistance + 0.5) {
          if (this.cooldown <= 0) {
            this.enter('roaring', ROAR_DURATION);
            this.cooldown = ROAR_COOLDOWN;
            return { state: 'roaring', target: null, speed: 0, lookAt: { ...player } };
          }
          // Hold position and watch.
          return { state: 'investigating', target: null, speed: 0, lookAt: { ...player } };
        }
        // Approach to keepDistance along the line toward the player.
        const k = (playerDist - c.keepDistance) / playerDist;
        const target = { x: self.x + (player.x - self.x) * k, z: self.z + (player.z - self.z) * k };
        return { state: 'investigating', target, speed: c.walkSpeed * 0.8, lookAt: { ...player } };
      }
      case 'roaring': {
        if (this.timer <= 0) {
          this.enter('idle', 3 + this.rand() * 4);
          return { state: 'idle', target: null, speed: 0, lookAt: null };
        }
        return { state: 'roaring', target: null, speed: 0, lookAt: player ? { ...player } : null };
      }
      default:
        return { state: 'idle', target: null, speed: 0, lookAt: null };
    }
  }
}

/** Preferred clip labels per state, most preferred first. Only existing clips are used. */
export const STATE_CLIPS: Record<BehaviourState, string[]> = {
  idle: ['Idle'],
  walking: ['Walk'],
  running: ['Run', 'Walk'],
  investigating: ['Walk', 'Idle'],
  roaring: ['Roar', 'Attack', 'Idle'],
};
