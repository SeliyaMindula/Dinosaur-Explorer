import * as THREE from 'three';
import { InputState, createInputState } from './input';
import { ObstacleGrid, ScatterItem, generateScatter, SCATTER_DENSITY, Vec2 } from './worldConfig';
import { AudioEngine } from './audio/AudioEngine';
import type { QualityLevel } from '../../lib/device';
import type { AudioSettings } from './worldStore';

/** Live handle each dinosaur actor registers so the player can find and collide with it. */
export interface ActorHandle {
  id: string;
  slug: string;
  position: THREE.Vector3;
  /** Collision radius in metres. */
  radius: number;
  height: number;
  /** Behaviour state label, for HUD/debug. */
  state: string;
}

/**
 * Mutable, per-mount world data shared between R3F components without
 * triggering React renders. Created once by WorldExperience.
 */
export interface WorldRuntime {
  input: InputState;
  player: { position: THREE.Vector3; velocity: THREE.Vector3; yaw: number; pitch: number; grounded: boolean };
  actors: Map<string, ActorHandle>;
  scatter: ScatterItem[];
  obstacles: ObstacleGrid;
  audio: AudioEngine;
  canvas: HTMLCanvasElement | null;
  /** When set, the camera eases to look at this point (inspection). */
  lookTarget: THREE.Vector3 | null;
}

export function createWorldRuntime(quality: QualityLevel, spawn: { position: Vec2; yaw: number }, audio: AudioSettings): WorldRuntime {
  const scatter = generateScatter(SCATTER_DENSITY[quality]);
  return {
    input: createInputState(),
    player: { position: new THREE.Vector3(spawn.position.x, 0, spawn.position.z), velocity: new THREE.Vector3(), yaw: spawn.yaw, pitch: -0.04, grounded: true },
    actors: new Map(),
    scatter,
    obstacles: ObstacleGrid.fromScatter(scatter),
    audio: new AudioEngine(audio),
    canvas: null,
    lookTarget: null,
  };
}

export interface QualitySettings {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  terrainSegments: number;
  fogDensity: number;
  /** Distance beyond which actors stop animating and hide. */
  actorCullDistance: number;
  /** Ambient occlusion, bloom, filmic tone mapping, vignette. */
  postFx: 'off' | 'medium' | 'high';
  environmentIntensity: number;
}

export const QUALITY: Record<QualityLevel, QualitySettings> = {
  low: { dpr: [0.75, 1], shadows: true, shadowMapSize: 1024, terrainSegments: 160, fogDensity: 0.013, actorCullDistance: 95, postFx: 'off', environmentIntensity: 0.9 },
  medium: { dpr: [1, 1.25], shadows: true, shadowMapSize: 2048, terrainSegments: 220, fogDensity: 0.0095, actorCullDistance: 130, postFx: 'medium', environmentIntensity: 0.75 },
  high: { dpr: [1, 1.5], shadows: true, shadowMapSize: 2048, terrainSegments: 300, fogDensity: 0.008, actorCullDistance: 170, postFx: 'high', environmentIntensity: 0.75 },
};
