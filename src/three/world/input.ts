import { useEffect } from 'react';

/**
 * Unified input state written by keyboard/mouse and touch controls and read
 * by the player controller each frame. Plain mutable object: no re-renders.
 */
export interface InputState {
  forward: number; // -1..1 (keyboard W/S or joystick Y)
  strafe: number; // -1..1 (keyboard A/D or joystick X)
  keys: Set<string>;
  joystick: { x: number; y: number };
  sprint: boolean;
  sprintToggle: boolean;
  jumpQueued: boolean;
  /** Accumulated look delta in pixels since last frame. */
  lookX: number;
  lookY: number;
}

export function createInputState(): InputState {
  return { forward: 0, strafe: 0, keys: new Set(), joystick: { x: 0, y: 0 }, sprint: false, sprintToggle: false, jumpQueued: false, lookX: 0, lookY: 0 };
}

const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space']);

function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

/** Recomputes axes from held keys plus the touch joystick. */
export function refreshAxes(input: InputState) {
  const k = input.keys;
  const kbF = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  const kbS = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  input.forward = Math.max(-1, Math.min(1, kbF + input.joystick.y));
  input.strafe = Math.max(-1, Math.min(1, kbS + input.joystick.x));
  input.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || input.sprintToggle;
}

interface KeyboardOptions {
  enabled: boolean;
  onInteract: () => void;
}

/**
 * Keyboard + mouse-look listeners with a clean lifecycle. Mouse movement is
 * only consumed while the pointer is locked to `canvas`.
 */
export function useDesktopInput(input: InputState, getCanvas: () => HTMLCanvasElement | null, { enabled, onInteract }: KeyboardOptions) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'KeyE' && !e.repeat) {
        onInteract();
        return;
      }
      if (!enabled) return;
      if (MOVE_KEYS.has(e.code)) {
        e.preventDefault();
        input.keys.add(e.code);
        if (e.code === 'Space' && !e.repeat) input.jumpQueued = true;
        refreshAxes(input);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      input.keys.delete(e.code);
      refreshAxes(input);
    };
    const clear = () => {
      input.keys.clear();
      refreshAxes(input);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!enabled || document.pointerLockElement !== getCanvas()) return;
      input.lookX += e.movementX;
      input.lookY += e.movementY;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('mousemove', onMouseMove);
    if (!enabled) clear();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [input, getCanvas, enabled, onInteract]);
}
