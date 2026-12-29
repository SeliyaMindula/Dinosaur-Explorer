import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { computeNormalization, describeClips, prepareModel, ClipInfo, NormalizeResult } from './modelUtils';
import { smoothUntexturedMeshes } from './smoothing';

/**
 * GLB loading options shared by every model in the app.
 * - Draco: decoder is only downloaded when a Draco-compressed file is loaded.
 * - Meshopt: decoder is bundled with three.js and enabled for all loads.
 */
const USE_DRACO = true;
const USE_MESHOPT = true;

export interface LoadedDinosaurModel {
  scene: THREE.Object3D;
  clips: ClipInfo[];
  normalization: NormalizeResult;
}

/**
 * Loads (and caches) a GLB, then returns an independent skinned clone so the
 * same model can appear several times with separate animation state.
 * Must be used inside <Suspense>.
 */
export function useDinosaurModel(path: string, target: { height?: number; fitSize?: number }, shadows = true): LoadedDinosaurModel {
  const gltf = useGLTF(path, USE_DRACO, USE_MESHOPT);
  const { height, fitSize } = target;
  return useMemo(() => {
    smoothUntexturedMeshes(gltf.scene);
    const scene = cloneSkinned(gltf.scene);
    prepareModel(scene, shadows);
    const normalization = computeNormalization(scene, { height, fitSize });
    return { scene, clips: describeClips(gltf.animations), normalization };
  }, [gltf, height, fitSize, shadows]);
}

export function preloadDinosaurModel(path: string): void {
  useGLTF.preload(path, USE_DRACO, USE_MESHOPT);
}
