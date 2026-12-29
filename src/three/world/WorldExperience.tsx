import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Box, IconButton, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import { useProgress } from '@react-three/drei';
import WorldScene from './WorldScene';
import Hud from './ui/Hud';
import MobileControls from './ui/MobileControls';
import { WorldIntro, PauseMenu, InspectPanel } from './ui/Overlays';
import { createWorldRuntime } from './runtime';
import { createWorldStore, useWorldState } from './worldStore';
import { useDesktopInput } from './input';
import { spawnNear, PLAYER_SPAWN, habitatFor } from './worldConfig';
import DinosaurViewer from '../viewer/DinosaurViewer';
import { getDinosaur } from '../../lib/dinosaurs';
import { isTouchDevice, suggestQuality, QualityLevel } from '../../lib/device';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { palette, fonts } from '../../theme';

/**
 * Prehistoric World orchestrator.
 *
 * Modes:  intro → explore ⇄ paused
 *                  explore → inspect → viewer (360° orbit, world rendering paused)
 *
 * The first-person camera (PlayerController) and the orbit camera
 * (DinosaurViewer) never share a camera: the viewer is a separate canvas
 * shown on top while the world's render loop is stopped.
 */
const WorldExperience: React.FC<{ focus?: string | null; quality?: QualityLevel | null }> = ({ focus, quality }) => {
  const touch = useMemo(() => isTouchDevice(), []);
  const reducedMotion = usePrefersReducedMotion();
  const store = useMemo(() => createWorldStore(quality ?? suggestQuality(), !quality), [quality]);
  const runtime = useMemo(() => {
    const spawn = focus && habitatFor(focus) ? spawnNear(focus) : { position: PLAYER_SPAWN, yaw: Math.PI };
    return createWorldRuntime(store.get().quality, spawn, store.get().audio);
  }, [focus, store]);

  const mode = useWorldState(store, (s) => s.mode);
  const inspecting = useWorldState(store, (s) => s.inspecting);
  const audioSettings = useWorldState(store, (s) => s.audio);
  const { progress, active } = useProgress();
  const loadedOnce = useRef(false);
  if (!active && progress >= 100) loadedOnce.current = true;
  const loading = !loadedOnce.current;

  // ---- Pointer lock -------------------------------------------------------
  const requestLock = useCallback(() => {
    if (touch) return;
    const canvas = runtime.canvas;
    if (!canvas || document.pointerLockElement === canvas) return;
    try {
      const result = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      result?.catch?.(() => undefined);
    } catch {
      /* Browser refused (e.g. too soon after Esc) – user can click again. */
    }
  }, [runtime, touch]);

  const releaseLock = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  useEffect(() => {
    const onChange = () => {
      const locked = document.pointerLockElement === runtime.canvas;
      store.set({ pointerLocked: locked });
      if (!locked && store.get().mode === 'explore' && !touch) store.set({ mode: 'paused' });
    };
    document.addEventListener('pointerlockchange', onChange);
    return () => document.removeEventListener('pointerlockchange', onChange);
  }, [runtime, store, touch]);

  // ---- Mode transitions ---------------------------------------------------
  const enter = useCallback(() => {
    runtime.audio.start();
    store.set({ mode: 'explore' });
    requestLock();
  }, [runtime, store, requestLock]);

  const resume = useCallback(() => {
    runtime.lookTarget = null;
    runtime.audio.resume();
    store.set({ mode: 'explore', inspecting: null });
    requestLock();
  }, [runtime, store, requestLock]);

  const pause = useCallback(() => {
    releaseLock();
    store.set({ mode: 'paused' });
  }, [releaseLock, store]);

  const inspect = useCallback(() => {
    const { nearby, mode: m } = store.get();
    if (m !== 'explore' || !nearby) return;
    const actor = runtime.actors.get(nearby.actorId);
    if (actor) runtime.lookTarget = new THREE.Vector3(actor.position.x, actor.position.y + actor.height * 0.55, actor.position.z);
    runtime.audio.chime();
    releaseLock();
    store.set({ mode: 'inspect', inspecting: nearby });
  }, [runtime, store, releaseLock]);

  const onInteractKey = useCallback(() => {
    const m = store.get().mode;
    if (m === 'explore') inspect();
    else if (m === 'inspect') resume();
  }, [store, inspect, resume]);

  useDesktopInput(runtime.input, () => runtime.canvas, { enabled: mode === 'explore', onInteract: onInteractKey });

  // Escape closes the inspection layers (pointer-lock Esc is handled by the browser).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      const m = store.get().mode;
      if (m === 'viewer') store.set({ mode: 'inspect' });
      else if (m === 'inspect') {
        runtime.lookTarget = null;
        store.set({ mode: 'paused', inspecting: null });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [runtime, store]);

  // Canvas click resumes exploration (pointer lock needs a user gesture).
  useEffect(() => {
    const canvas = runtime.canvas;
    if (!canvas || touch) return;
    const onClick = () => store.get().mode === 'explore' && requestLock();
    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [runtime, store, requestLock, touch, mode]);

  // ---- Audio lifecycle ----------------------------------------------------
  useEffect(() => runtime.audio.apply(audioSettings), [runtime, audioSettings]);
  useEffect(() => {
    const onVisibility = () => (document.hidden ? runtime.audio.suspend() : store.get().mode !== 'intro' && runtime.audio.resume());
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [runtime, store]);

  // Release everything when leaving the world.
  useEffect(
    () => () => {
      if (document.pointerLockElement) document.exitPointerLock();
      runtime.audio.dispose();
    },
    [runtime]
  );

  const inspectedDino = inspecting ? getDinosaur(inspecting.slug) : undefined;
  const focusDino = focus ? getDinosaur(focus) : undefined;

  return (
    <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#000', userSelect: 'none' }}>
      <WorldScene runtime={runtime} store={store} touch={touch} reducedMotion={reducedMotion} />

      {/* Cinematic vignette */}
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)' }} />

      {mode === 'intro' && <WorldIntro touch={touch} progress={progress} loading={loading} onEnter={enter} focusName={focusDino?.name} />}

      {(mode === 'explore' || mode === 'inspect') && <Hud store={store} touch={touch} onInspect={inspect} onMenu={pause} />}
      {mode === 'explore' && touch && <MobileControls input={runtime.input} />}

      {mode === 'paused' && <PauseMenu store={store} touch={touch} onResume={resume} />}

      {mode === 'inspect' && inspectedDino && <InspectPanel dino={inspectedDino} onReturn={resume} onOpenViewer={() => store.set({ mode: 'viewer' })} />}

      {mode === 'viewer' && inspectedDino?.model && (
        <Box sx={{ position: 'absolute', inset: 0, backgroundColor: palette.night, display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.3s ease-out' }} role="dialog" aria-label={`${inspectedDino.name} 360° view`}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5, borderBottom: `1px solid ${alpha(palette.bone, 0.08)}` }}>
            <Typography sx={{ fontFamily: fonts.display, fontSize: '1.6rem' }}>{inspectedDino.name}</Typography>
            <IconButton aria-label="Close 360° view" onClick={() => store.set({ mode: 'inspect' })} autoFocus>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, position: 'relative' }}>
            <DinosaurViewer name={inspectedDino.name} model={inspectedDino.model} height="100%" />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default WorldExperience;
