import { useSyncExternalStore } from 'react';
import type { QualityLevel } from '../../lib/device';

/**
 * Small external store for world UI state (HUD, menus, inspection).
 * Per-frame data (positions, input) never goes through here: it lives in
 * mutable refs on the WorldRuntime to avoid React re-renders every frame.
 */
export type WorldMode = 'intro' | 'loading' | 'explore' | 'paused' | 'inspect' | 'viewer';

export interface NearbyDinosaur {
  actorId: string;
  slug: string;
}

export interface AudioSettings {
  master: number;
  ambient: number;
  effects: number;
  muted: boolean;
}

export interface WorldUiState {
  mode: WorldMode;
  nearby: NearbyDinosaur | null;
  inspecting: NearbyDinosaur | null;
  discovered: string[];
  quality: QualityLevel;
  audio: AudioSettings;
  pointerLocked: boolean;
  /** True while the graphics level is chosen automatically (see AutoQuality). */
  autoQuality: boolean;
  /** Short message shown on the HUD, e.g. after an automatic quality change. */
  notice: string | null;
}

const AUDIO_KEY = 'dino-explorer:audio';

function loadAudio(): AudioSettings {
  const fallback: AudioSettings = { master: 0.8, ambient: 0.7, effects: 0.8, muted: false };
  try {
    const raw = window.localStorage.getItem(AUDIO_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function createWorldStore(quality: QualityLevel, autoQuality = true) {
  let state: WorldUiState = {
    mode: 'intro',
    nearby: null,
    inspecting: null,
    discovered: [],
    quality,
    audio: loadAudio(),
    pointerLocked: false,
    autoQuality,
    notice: null,
  };
  const listeners = new Set<() => void>();

  const store = {
    get: () => state,
    set(patch: Partial<WorldUiState> | ((s: WorldUiState) => Partial<WorldUiState>)) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      let changed = false;
      for (const k of Object.keys(next) as (keyof WorldUiState)[]) {
        if (next[k] !== state[k]) changed = true;
      }
      if (!changed) return;
      state = { ...state, ...next };
      if (next.audio) {
        try {
          window.localStorage.setItem(AUDIO_KEY, JSON.stringify(state.audio));
        } catch {
          /* ignore */
        }
      }
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return store;
}

export type WorldStore = ReturnType<typeof createWorldStore>;

export function useWorldState<T>(store: WorldStore, selector: (s: WorldUiState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}
