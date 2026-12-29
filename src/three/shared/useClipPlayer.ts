import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ClipInfo } from './modelUtils';

export interface ClipPlayerOptions {
  /** Label of the clip to play, or null for none. */
  clip: string | null;
  playing?: boolean;
  speed?: number;
  fade?: number;
  /** When false the mixer is not advanced (used to pause distant animals). */
  active?: () => boolean;
}

/**
 * Drives a THREE.AnimationMixer for a model root and cross-fades between
 * clips by label. Only clips that actually exist are ever played.
 */
export function useClipPlayer(root: THREE.Object3D, clips: ClipInfo[], opts: ClipPlayerOptions) {
  const { clip, playing = true, speed = 1, fade = 0.35 } = opts;
  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  const current = useRef<THREE.AnimationAction | null>(null);
  const activeRef = useRef(opts.active);
  activeRef.current = opts.active;

  useEffect(() => {
    const info = clip ? clips.find((c) => c.label === clip) : undefined;
    const next = info ? mixer.clipAction(info.clip) : null;
    if (next === current.current) return;
    if (next) {
      next.reset();
      next.setEffectiveWeight(1);
      next.play();
      if (current.current) next.crossFadeFrom(current.current, fade, false);
    } else if (current.current) {
      current.current.fadeOut(fade);
    }
    current.current = next;
  }, [clip, clips, mixer, fade]);

  useEffect(() => {
    mixer.timeScale = playing ? speed : 0;
  }, [mixer, playing, speed]);

  useEffect(
    () => () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
    [mixer, root]
  );

  useFrame((_, delta) => {
    if (activeRef.current && !activeRef.current()) return;
    mixer.update(Math.min(delta, 0.1));
  });

  return mixer;
}
