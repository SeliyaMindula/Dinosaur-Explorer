import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { QualityLevel } from '../../lib/device';
import type { WorldStore } from './worldStore';

const WINDOW_SECONDS = 4;
const MIN_FPS = 24;
const LOWER: Record<QualityLevel, QualityLevel | null> = { high: 'medium', medium: 'low', low: null };
const LABEL: Record<QualityLevel, string> = { high: 'High', medium: 'Medium', low: 'Low' };

/**
 * Safety net for slow devices: if the frame rate stays below MIN_FPS for two
 * measurement windows in a row while exploring, step graphics down one level
 * and tell the player. Only runs while the quality is automatic: choosing a
 * level in the menu (or with ?quality=) turns it off.
 */
export default function AutoQuality({ store }: { store: WorldStore }) {
  const acc = useRef({ time: 0, frames: 0, slowWindows: 0, warm: false, key: '' });
  useFrame((_, dt) => {
    const s = store.get();
    const a = acc.current;
    const key = s.quality + s.mode;
    if (key !== a.key) {
      // New quality or mode: let shaders compile before measuring again.
      Object.assign(a, { time: 0, frames: 0, slowWindows: 0, warm: false, key });
    }
    const lower = LOWER[s.quality];
    if (!s.autoQuality || s.mode !== 'explore' || !lower) return;
    a.time += Math.min(dt, 0.5);
    a.frames++;
    if (a.time < WINDOW_SECONDS) return;
    const fps = a.frames / a.time;
    a.time = 0;
    a.frames = 0;
    if (!a.warm) {
      a.warm = true;
      return;
    }
    a.slowWindows = fps < MIN_FPS ? a.slowWindows + 1 : 0;
    if (a.slowWindows >= 2) {
      store.set({ quality: lower, notice: `Graphics lowered to ${LABEL[lower]} for a smoother frame rate. You can change this in the menu.` });
    }
  });
  return null;
}
