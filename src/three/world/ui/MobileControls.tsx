import React, { useRef, useState } from 'react';
import { Box, IconButton } from '@mui/material';
import { alpha } from '@mui/material/styles';
import KeyboardDoubleArrowUpIcon from '@mui/icons-material/KeyboardDoubleArrowUp';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import { InputState, refreshAxes } from '../input';
import { palette } from '../../../theme';

const JOY_RADIUS = 56;

/**
 * Touch controls: left virtual joystick for movement, drag anywhere on the
 * right side to look, plus jump and sprint buttons. Interaction is handled
 * by the HUD's on-screen "Inspect" button.
 */
const MobileControls: React.FC<{ input: InputState }> = ({ input }) => {
  const joyId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lookId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false, ox: 0, oy: 0 });
  const [sprint, setSprint] = useState(false);

  const onJoyDown = (e: React.PointerEvent) => {
    if (joyId.current !== null) return;
    joyId.current = e.pointerId;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    joyOrigin.current = { x: e.clientX, y: e.clientY };
    setKnob({ x: 0, y: 0, active: true, ox: e.clientX, oy: e.clientY });
  };
  const onJoyMove = (e: React.PointerEvent) => {
    if (e.pointerId !== joyId.current) return;
    let dx = e.clientX - joyOrigin.current.x;
    let dy = e.clientY - joyOrigin.current.y;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      dx = (dx / len) * JOY_RADIUS;
      dy = (dy / len) * JOY_RADIUS;
    }
    input.joystick.x = dx / JOY_RADIUS;
    input.joystick.y = -dy / JOY_RADIUS;
    refreshAxes(input);
    setKnob((k) => ({ ...k, x: dx, y: dy }));
  };
  const onJoyUp = (e: React.PointerEvent) => {
    if (e.pointerId !== joyId.current) return;
    joyId.current = null;
    input.joystick.x = 0;
    input.joystick.y = 0;
    refreshAxes(input);
    setKnob({ x: 0, y: 0, active: false, ox: 0, oy: 0 });
  };

  const onLookDown = (e: React.PointerEvent) => {
    if (lookId.current !== null) return;
    lookId.current = e.pointerId;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };
  const onLookMove = (e: React.PointerEvent) => {
    if (e.pointerId !== lookId.current) return;
    input.lookX += e.clientX - lookLast.current.x;
    input.lookY += e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };
  const onLookUp = (e: React.PointerEvent) => {
    if (e.pointerId === lookId.current) lookId.current = null;
  };

  const roundBtn = {
    width: 60,
    height: 60,
    color: palette.bone,
    backgroundColor: alpha(palette.midnight, 0.45),
    border: `1px solid ${alpha(palette.bone, 0.25)}`,
    backdropFilter: 'blur(6px)',
    '&:hover': { backgroundColor: alpha(palette.midnight, 0.6) },
  };

  return (
    <Box sx={{ position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none' }}>
      {/* Movement zone (left half) */}
      <Box
        aria-label="Movement joystick"
        onPointerDown={onJoyDown}
        onPointerMove={onJoyMove}
        onPointerUp={onJoyUp}
        onPointerCancel={onJoyUp}
        sx={{ position: 'absolute', left: 0, top: '35%', bottom: 0, width: '45%' }}
      >
        {!knob.active && (
          <Box sx={{ position: 'absolute', left: 36, bottom: 48, width: JOY_RADIUS * 2, height: JOY_RADIUS * 2, borderRadius: '50%', border: `1px solid ${alpha(palette.bone, 0.25)}`, backgroundColor: alpha(palette.midnight, 0.25) }} />
        )}
      </Box>
      {knob.active && (
        <Box sx={{ position: 'fixed', left: knob.ox - JOY_RADIUS, top: knob.oy - JOY_RADIUS, width: JOY_RADIUS * 2, height: JOY_RADIUS * 2, borderRadius: '50%', border: `1px solid ${alpha(palette.bone, 0.35)}`, backgroundColor: alpha(palette.midnight, 0.3), pointerEvents: 'none' }}>
          <Box sx={{ position: 'absolute', left: JOY_RADIUS - 24 + knob.x, top: JOY_RADIUS - 24 + knob.y, width: 48, height: 48, borderRadius: '50%', backgroundColor: alpha(palette.bone, 0.55) }} />
        </Box>
      )}

      {/* Look zone (right side) */}
      <Box
        aria-label="Drag to look around"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
        sx={{ position: 'absolute', right: 0, top: 70, bottom: 0, width: '55%' }}
      />

      {/* Action buttons */}
      <Box sx={{ position: 'absolute', right: 20, bottom: 36, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <IconButton
          aria-label="Sprint"
          aria-pressed={sprint}
          onClick={() => {
            const next = !sprint;
            setSprint(next);
            input.sprintToggle = next;
            refreshAxes(input);
          }}
          sx={{ ...roundBtn, color: sprint ? palette.goldSoft : palette.bone, borderColor: sprint ? palette.gold : alpha(palette.bone, 0.25) }}
        >
          <DirectionsRunIcon />
        </IconButton>
        <IconButton aria-label="Jump" onPointerDown={() => (input.jumpQueued = true)} sx={roundBtn}>
          <KeyboardDoubleArrowUpIcon />
        </IconButton>
      </Box>
    </Box>
  );
};

export default MobileControls;
