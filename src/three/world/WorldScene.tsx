import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Sky, Lighting, FOG_COLOR } from './scene/Atmosphere';
import { Terrain, Water } from './scene/Terrain';
import { Vegetation, preloadVegetation } from './scene/Vegetation';
import PostEffects from './scene/PostEffects';
import AutoQuality from './AutoQuality';
import PlayerController from './PlayerController';
import DinosaurActor from './DinosaurActor';
import { HABITATS } from './worldConfig';
import { QUALITY, WorldRuntime } from './runtime';
import { useWorldState, WorldStore } from './worldStore';
import { getDinosaur, heightInMetres } from '../../lib/dinosaurs';
import { ThreeErrorBoundary } from '../viewer/ErrorFallback';

preloadVegetation();

interface WorldSceneProps {
  runtime: WorldRuntime;
  store: WorldStore;
  touch: boolean;
  reducedMotion: boolean;
}

/** Each resident loads independently so one failed model never breaks the world. */
const Residents: React.FC<{ runtime: WorldRuntime; store: WorldStore; shadows: boolean; cullDistance: number }> = ({ runtime, store, shadows, cullDistance }) => {
  const residents = useMemo(
    () =>
      HABITATS.flatMap((h) => {
        const dino = getDinosaur(h.slug);
        if (!dino?.model) return [];
        const height = heightInMetres(dino) ?? h.fallbackHeight;
        return Array.from({ length: h.count }, (_, i) => ({ key: `${h.slug}-${i}`, habitat: h, model: dino.model!, height, index: i }));
      }),
    []
  );
  return (
    <>
      {residents.map((r) => (
        <ThreeErrorBoundary key={r.key} fallback={() => null}>
          <Suspense fallback={null}>
            <DinosaurActor id={r.key} index={r.index} habitat={r.habitat} model={r.model} heightM={r.height} runtime={runtime} store={store} shadows={shadows} cullDistance={cullDistance} />
          </Suspense>
        </ThreeErrorBoundary>
      ))}
    </>
  );
};

/** The 3D prehistoric forest. Rendering pauses entirely while the 360° viewer is open. */
const WorldScene: React.FC<WorldSceneProps> = ({ runtime, store, touch, reducedMotion }) => {
  const quality = useWorldState(store, (s) => s.quality);
  const mode = useWorldState(store, (s) => s.mode);
  const q = QUALITY[quality];
  const [dprFactor, setDprFactor] = useState(1);
  const dpr = Math.max(0.5, Math.min(q.dpr[1], q.dpr[1] * dprFactor));
  const post = q.postFx !== 'off';

  return (
    <Canvas
      shadows={q.shadows ? 'soft' : false}
      dpr={[Math.min(q.dpr[0], dpr), dpr]}
      frameloop={mode === 'viewer' ? 'never' : 'always'}
      camera={{ fov: 68, near: 0.1, far: 600 }}
      gl={{ antialias: !post && quality !== 'low', powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        runtime.canvas = gl.domElement;
      }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      aria-hidden
    >
      <ToneMappingSwitch post={post} />
      <AutoQuality store={store} />
      <PerformanceMonitor onDecline={() => setDprFactor((f) => Math.max(0.5, f - 0.15))} onIncline={() => setDprFactor((f) => Math.min(1, f + 0.1))} />
      <fogExp2 attach="fog" args={[FOG_COLOR, q.fogDensity]} />
      <Suspense fallback={null}>
        <Sky environmentIntensity={q.environmentIntensity} />
        <Lighting runtime={runtime} shadows={q.shadows} shadowMapSize={q.shadowMapSize} />
        <Terrain segments={q.terrainSegments} receiveShadow={q.shadows} />
        <Water />
        <Vegetation scatter={runtime.scatter} shadows={q.shadows} runtime={runtime} quality={quality} />
      </Suspense>
      <Residents runtime={runtime} store={store} shadows={q.shadows} cullDistance={q.actorCullDistance} />
      <PlayerController runtime={runtime} store={store} touch={touch} reducedMotion={reducedMotion} />
      {post && <PostEffects high={q.postFx === 'high'} />}
    </Canvas>
  );
};

/**
 * With post-processing, tone mapping happens in the composer (HDR pipeline);
 * without it, the renderer applies ACES directly.
 */
function ToneMappingSwitch({ post }: { post: boolean }) {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1;
  }, [gl, post]);
  return null;
}

export default WorldScene;
