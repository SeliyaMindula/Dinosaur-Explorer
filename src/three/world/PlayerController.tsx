import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { WorldRuntime } from './runtime';
import type { WorldStore } from './worldStore';
import { Circle, groundHeight, isInWater, PLAYER_EYE_HEIGHT, PLAYER_RADIUS, resolveCollisions, riverDistance } from './worldConfig';

const WALK_SPEED = 4.2;
const SPRINT_SPEED = 8.5;
const WATER_FACTOR = 0.55;
const ACCEL = 10;
const AIR_CONTROL = 0.35;
const GRAVITY = 22;
const JUMP_VELOCITY = 7.2;
const MOUSE_SENSITIVITY = 0.0022;
const TOUCH_SENSITIVITY = 0.0055;
const PITCH_LIMIT = 1.45;
const INTERACT_RANGE = 7;

function angleLerp(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

interface PlayerControllerProps {
  runtime: WorldRuntime;
  store: WorldStore;
  touch: boolean;
  reducedMotion: boolean;
}

/**
 * First-person controller. All simulation runs in useFrame against mutable
 * runtime state; React never re-renders per frame. Only active while the
 * world mode is "explore"; other modes freeze movement (and, during
 * inspection, ease the camera to face the animal).
 */
const PlayerController: React.FC<PlayerControllerProps> = ({ runtime, store, touch, reducedMotion }) => {
  const camera = useThree((s) => s.camera);
  const stride = useRef(0);
  const bob = useRef(0);
  const riverTimer = useRef(0);
  const nearbyId = useRef<string | null>(null);
  const actorCircles = useRef<Circle[]>([]);
  const wish = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3());
  const toActor = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const p = runtime.player.position;
    p.y = groundHeight(p.x, p.z) + PLAYER_EYE_HEIGHT;
    camera.position.copy(p);
    camera.rotation.set(runtime.player.pitch, runtime.player.yaw, 0, 'YXZ');
  }, [camera, runtime]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { input, player } = runtime;
    const mode = store.get().mode;
    const active = mode === 'explore';

    // ---- Look -------------------------------------------------------------
    const sens = touch ? TOUCH_SENSITIVITY : MOUSE_SENSITIVITY;
    if (active) {
      player.yaw -= input.lookX * sens;
      player.pitch = THREE.MathUtils.clamp(player.pitch - input.lookY * sens, -PITCH_LIMIT, PITCH_LIMIT);
    }
    input.lookX = 0;
    input.lookY = 0;

    if (runtime.lookTarget) {
      const t = runtime.lookTarget;
      const dx = t.x - player.position.x;
      const dz = t.z - player.position.z;
      const dy = t.y - player.position.y;
      const targetYaw = Math.atan2(-dx, -dz);
      const targetPitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.8, 0.8);
      const k = 1 - Math.exp(-4 * dt);
      player.yaw = angleLerp(player.yaw, targetYaw, k);
      player.pitch += (targetPitch - player.pitch) * k;
    }

    // ---- Move -------------------------------------------------------------
    const pos = player.position;
    const vel = player.velocity;
    const inWater = isInWater(pos.x, pos.z);
    forward.current.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = { x: -forward.current.z, z: forward.current.x };
    const w = wish.current.set(0, 0, 0);
    if (active) {
      w.x = forward.current.x * input.forward + right.x * input.strafe;
      w.z = forward.current.z * input.forward + right.z * input.strafe;
      const len = Math.hypot(w.x, w.z);
      if (len > 1) w.multiplyScalar(1 / len);
      const speed = (input.sprint ? SPRINT_SPEED : WALK_SPEED) * (inWater ? WATER_FACTOR : 1);
      w.multiplyScalar(speed);
    }
    const accel = (player.grounded ? ACCEL : ACCEL * AIR_CONTROL) * dt;
    const k = 1 - Math.exp(-accel);
    vel.x += (w.x - vel.x) * k;
    vel.z += (w.z - vel.z) * k;

    if (active && input.jumpQueued && player.grounded && !inWater) {
      vel.y = JUMP_VELOCITY;
      player.grounded = false;
    }
    input.jumpQueued = false;
    vel.y -= GRAVITY * dt;

    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    pos.y += vel.y * dt;

    // ---- Collide ------------------------------------------------------------
    const circles = actorCircles.current;
    circles.length = 0;
    runtime.actors.forEach((a) => circles.push({ x: a.position.x, z: a.position.z, radius: a.radius }));
    resolveCollisions(pos, PLAYER_RADIUS, runtime.obstacles, circles);

    // ---- Ground -------------------------------------------------------------
    const ground = groundHeight(pos.x, pos.z) + PLAYER_EYE_HEIGHT;
    const wasGrounded = player.grounded;
    if (pos.y <= ground || (wasGrounded && vel.y <= 0 && pos.y - ground < 0.6)) {
      pos.y = ground;
      vel.y = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }

    // ---- Camera (with subtle head bob) -------------------------------------
    const horizontalSpeed = Math.hypot(vel.x, vel.z);
    if (player.grounded && horizontalSpeed > 0.5 && !reducedMotion) bob.current += dt * horizontalSpeed * 1.6;
    const bobOffset = reducedMotion ? 0 : Math.sin(bob.current) * Math.min(horizontalSpeed / SPRINT_SPEED, 1) * 0.05;
    camera.position.set(pos.x, pos.y + bobOffset, pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

    // ---- Audio --------------------------------------------------------------
    if (player.grounded && horizontalSpeed > 0.8) {
      stride.current += horizontalSpeed * dt;
      const strideLength = input.sprint ? 2.6 : 1.9;
      if (stride.current > strideLength) {
        stride.current = 0;
        runtime.audio.footstep(inWater, input.sprint);
      }
    }
    riverTimer.current -= dt;
    if (riverTimer.current <= 0) {
      riverTimer.current = 0.25;
      runtime.audio.setRiverDistance(riverDistance(pos.x, pos.z));
    }

    // ---- Interaction detection ---------------------------------------------
    if (mode === 'explore') {
      let best: { id: string; slug: string; score: number } | null = null;
      runtime.actors.forEach((a) => {
        toActor.current.set(a.position.x - pos.x, 0, a.position.z - pos.z);
        const d = toActor.current.length() - a.radius;
        if (d > INTERACT_RANGE) return;
        const facing = toActor.current.normalize().dot(forward.current);
        if (facing < 0.35) return;
        const score = d - facing * 2;
        if (!best || score < best.score) best = { id: a.id, slug: a.slug, score };
      });
      const found = best as { id: string; slug: string } | null;
      const id = found?.id ?? null;
      if (id !== nearbyId.current) {
        nearbyId.current = id;
        store.set((s) => {
          if (!found) return { nearby: null };
          const isNew = !s.discovered.includes(found.slug);
          if (isNew) runtime.audio.chime();
          return { nearby: { actorId: found.id, slug: found.slug }, discovered: isNew ? [...s.discovered, found.slug] : s.discovered };
        });
      }
    }
  });

  return null;
};

export default PlayerController;
