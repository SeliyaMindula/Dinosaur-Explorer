import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import type { WorldRuntime } from '../runtime';
import { SKY_HDRI } from '../worldAssets';

/**
 * Sky, image-based lighting and sun.
 *
 * The misty-morning HDRI (Poly Haven, CC0) is both the visible sky and the
 * environment light, so every PBR surface picks up physically plausible
 * ambient light and reflections. Fog uses the HDRI's measured horizon
 * radiance, so distant terrain dissolves into the sky without a seam.
 */

/** Linear horizon radiance sampled from the HDRI (≈0.83, 0.83, 0.87), slightly darkened. */
export const FOG_COLOR = new THREE.Color().setRGB(0.55, 0.59, 0.6, THREE.LinearSRGBColorSpace);
/** Sun direction measured from the HDRI's brightest region (elevation ≈47°). */
export const SUN_DIRECTION = new THREE.Vector3(0.541, 0.735, 0.409).normalize();

export const Sky: React.FC<{ environmentIntensity: number }> = ({ environmentIntensity }) => (
  <Environment files={SKY_HDRI} background backgroundIntensity={0.8} environmentIntensity={environmentIntensity} />
);

/** Directional sun for shadows. The shadow frustum follows the player for crisp nearby shadows. */
export const Lighting: React.FC<{ runtime: WorldRuntime; shadows: boolean; shadowMapSize: number }> = ({ runtime, shadows, shadowMapSize }) => {
  const sun = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const p = runtime.player.position;
    if (!sun.current) return;
    // Snap to a coarse grid to avoid shadow shimmering while walking.
    const sx = Math.round(p.x / 4) * 4;
    const sz = Math.round(p.z / 4) * 4;
    target.position.set(sx, p.y, sz);
    sun.current.position.set(sx + SUN_DIRECTION.x * 90, p.y + SUN_DIRECTION.y * 90, sz + SUN_DIRECTION.z * 90);
    target.updateMatrixWorld();
  });
  return (
    <>
      {/* Small warm/cool bounce on top of the HDRI ambient */}
      <hemisphereLight args={['#d9dccf', '#3b3426', 0.25]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        color="#fff0dc"
        intensity={2.1}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={1}
        shadow-camera-far={240}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
    </>
  );
};
