import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useDinosaurModel } from '../shared/useDinosaurModel';
import { useClipPlayer } from '../shared/useClipPlayer';
import { findClip } from '../shared/modelUtils';
import { DinosaurBrain, STATE_CLIPS, BehaviourState } from './behaviour/DinosaurBrain';
import { Circle, groundHeight, Habitat, mulberry32, resolveCollisions } from './worldConfig';
import type { ActorHandle, WorldRuntime } from './runtime';
import type { WorldStore } from './worldStore';
import type { DinosaurModelConfig } from '../../lib/dinosaurs';

interface DinosaurActorProps {
  id: string;
  index: number;
  habitat: Habitat;
  model: DinosaurModelConfig;
  heightM: number;
  runtime: WorldRuntime;
  store: WorldStore;
  shadows: boolean;
  cullDistance: number;
}

function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function angleLerp(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * A single animated dinosaur in the world. Behaviour comes from
 * DinosaurBrain (pure logic); this component applies its intent to the
 * model, keeps it on the terrain, avoids obstacles and selects clips.
 */
const DinosaurActor: React.FC<DinosaurActorProps> = ({ id, index, habitat, model, heightM, runtime, store, shadows, cullDistance }) => {
  const loaded = useDinosaurModel(model.modelPath, { height: heightM }, shadows);
  const group = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const visible = useRef(true);
  const lastState = useRef<BehaviourState>('idle');
  const others = useRef<Circle[]>([]);
  const [clip, setClip] = useState<string | null>(() => findClip(loaded.clips, STATE_CLIPS.idle)?.label ?? null);

  const radius = Math.max(0.35, heightM * habitat.bodyRadiusFactor);

  const { brain, handle } = useMemo(() => {
    const rand = mulberry32(seedFrom(`${id}:${index}`));
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * habitat.radius * 0.7;
    const start = new THREE.Vector3(habitat.center.x + Math.cos(a) * r, 0, habitat.center.z + Math.sin(a) * r);
    start.y = groundHeight(start.x, start.z);
    yaw.current = rand() * Math.PI * 2;
    const b = new DinosaurBrain(
      {
        home: habitat.center,
        radius: habitat.radius,
        walkSpeed: habitat.walkSpeed,
        runSpeed: habitat.runSpeed,
        detectRadius: habitat.detectRadius,
        temperament: habitat.temperament,
        keepDistance: radius + 5,
      },
      rand
    );
    const h: ActorHandle = { id, slug: habitat.slug, position: start, radius, height: heightM, state: 'idle' };
    return { brain: b, handle: h };
  }, [id, index, habitat, radius, heightM]);

  useEffect(() => {
    runtime.actors.set(id, handle);
    return () => {
      runtime.actors.delete(id);
    };
  }, [runtime, id, handle]);

  useClipPlayer(loaded.scene, loaded.clips, { clip, active: () => visible.current && store.get().mode !== 'viewer' });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const g = group.current;
    if (!g) return;
    const pos = handle.position;
    const player = runtime.player.position;
    const dPlayer = Math.hypot(pos.x - player.x, pos.z - player.z);

    // Distance culling: hide and stop animating far-away animals.
    visible.current = dPlayer < cullDistance;
    g.visible = visible.current;

    const ui = store.get();
    const beingInspected = ui.inspecting?.actorId === id && (ui.mode === 'inspect' || ui.mode === 'viewer');
    const playerAware = ui.mode === 'explore' || ui.mode === 'paused';

    let state: BehaviourState;
    let moving = false;
    if (beingInspected) {
      // Hold still and look at the observer while being studied.
      state = 'idle';
      yaw.current = angleLerp(yaw.current, Math.atan2(player.x - pos.x, player.z - pos.z), 1 - Math.exp(-2 * dt));
    } else {
      const out = brain.update(dt, pos, playerAware ? player : null);
      state = out.state;
      const turnRate = 1 - Math.exp(-(out.state === 'running' ? 5 : 2.5) * dt);
      if (out.target && out.speed > 0) {
        const dx = out.target.x - pos.x;
        const dz = out.target.z - pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01) {
          const desired = Math.atan2(dx, dz);
          yaw.current = angleLerp(yaw.current, desired, turnRate);
          // Move along the current heading so turns look natural.
          const step = Math.min(out.speed * dt, d);
          pos.x += Math.sin(yaw.current) * step;
          pos.z += Math.cos(yaw.current) * step;
          moving = true;
        }
      } else if (out.lookAt) {
        yaw.current = angleLerp(yaw.current, Math.atan2(out.lookAt.x - pos.x, out.lookAt.z - pos.z), turnRate);
      }
    }

    // Avoid trees, rocks, other animals and the player.
    const circles = others.current;
    circles.length = 0;
    runtime.actors.forEach((a) => a.id !== id && circles.push({ x: a.position.x, z: a.position.z, radius: a.radius }));
    circles.push({ x: player.x, z: player.z, radius: 0.6 });
    resolveCollisions(pos, radius * 0.7, runtime.obstacles, circles);

    const targetY = groundHeight(pos.x, pos.z);
    pos.y += (targetY - pos.y) * (1 - Math.exp(-10 * dt));
    g.position.copy(pos);
    g.rotation.y = yaw.current + model.yawOffset;

    // Map behaviour state → an animation clip that actually exists.
    const prefs = state === 'investigating' && !moving ? STATE_CLIPS.idle : STATE_CLIPS[state];
    const nextClip = findClip(loaded.clips, prefs)?.label ?? null;
    if (nextClip !== clip) setClip(nextClip);

    if (state !== lastState.current) {
      if (state === 'roaring' && dPlayer < 60) void runtime.audio.dinosaurCall(habitat.slug, 1 - dPlayer / 60);
      lastState.current = state;
    }
    handle.state = state;
  });

  const { scale, offset } = loaded.normalization;
  return (
    <group ref={group}>
      <group position={offset} scale={scale}>
        <primitive object={loaded.scene} />
      </group>
    </group>
  );
};

export default DinosaurActor;
