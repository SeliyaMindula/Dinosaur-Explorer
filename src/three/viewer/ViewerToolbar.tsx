import React from 'react';
import { Box, Divider, IconButton, MenuItem, Select, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import ThreeSixtyIcon from '@mui/icons-material/ThreeSixty';
import { palette } from '../../theme';

interface ViewerToolbarProps {
  clips: string[];
  clip: string | null;
  onClip: (clip: string) => void;
  playing: boolean;
  onTogglePlay: () => void;
  speed: number;
  onSpeed: (speed: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onReset: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  skeleton?: { available: boolean; active: boolean; onToggle: () => void };
}

const btn = { color: palette.bone, '&:hover': { backgroundColor: alpha(palette.bone, 0.08) } };

/**
 * Viewer controls. Animation controls only render for clips that exist in
 * the loaded GLB, and the skeleton toggle only when a skeleton model exists.
 */
const ViewerToolbar: React.FC<ViewerToolbarProps> = (p) => (
  <Box
    role="toolbar"
    aria-label="3D viewer controls"
    sx={{
      position: 'absolute',
      left: '50%',
      bottom: 12,
      transform: 'translateX(-50%)',
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
      px: 1,
      py: 0.5,
      maxWidth: 'calc(100% - 24px)',
      overflowX: 'auto',
      borderRadius: 1,
      backgroundColor: alpha(palette.midnight, 0.82),
      backdropFilter: 'blur(10px)',
      border: `1px solid ${alpha(palette.bone, 0.1)}`,
    }}
  >
    {p.clips.length > 0 && (
      <>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={p.clip}
          onChange={(_, v) => v && p.onClip(v)}
          aria-label="Animation"
          sx={{ display: { xs: 'none', sm: 'flex' }, '& .MuiToggleButton-root': { border: 0, px: 1.25, color: alpha(palette.bone, 0.7), textTransform: 'none' }, '& .Mui-selected': { color: `${palette.goldSoft} !important` } }}
        >
          {p.clips.map((c) => (
            <ToggleButton key={c} value={c}>
              {c}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Select
          size="small"
          value={p.clip ?? ''}
          onChange={(e) => p.onClip(String(e.target.value))}
          inputProps={{ 'aria-label': 'Animation' }}
          sx={{ display: { xs: 'flex', sm: 'none' }, minWidth: 96, fontSize: '0.85rem', '& fieldset': { border: 0 } }}
        >
          {p.clips.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </Select>
        <Tooltip title={p.playing ? 'Pause animation' : 'Play animation'}>
          <IconButton size="small" onClick={p.onTogglePlay} aria-label={p.playing ? 'Pause animation' : 'Play animation'} sx={btn}>
            {p.playing ? <PauseIcon fontSize="small" /> : <PlayArrowIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        <Select
          size="small"
          value={p.speed}
          onChange={(e) => p.onSpeed(Number(e.target.value))}
          inputProps={{ 'aria-label': 'Animation speed' }}
          sx={{ minWidth: 64, fontSize: '0.8rem', '& fieldset': { border: 0 } }}
        >
          {[0.25, 0.5, 1, 1.5].map((s) => (
            <MenuItem key={s} value={s}>
              {s}×
            </MenuItem>
          ))}
        </Select>
        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
      </>
    )}
    {p.clips.length === 0 && (
      <Typography variant="caption" color="text.secondary" sx={{ px: 1, whiteSpace: 'nowrap' }}>
        No animations in this model
      </Typography>
    )}
    {p.skeleton?.available && (
      <Tooltip title={p.skeleton.active ? 'Show skin' : 'Show skeleton'}>
        <ToggleButton value="skeleton" size="small" selected={p.skeleton.active} onChange={p.skeleton.onToggle} sx={{ border: 0, textTransform: 'none' }}>
          Skeleton
        </ToggleButton>
      </Tooltip>
    )}
    <Stack direction="row">
      <Tooltip title={p.autoRotate ? 'Stop turntable' : 'Turntable rotation'}>
        <IconButton size="small" onClick={p.onToggleAutoRotate} aria-pressed={p.autoRotate} aria-label="Toggle turntable rotation" sx={{ ...btn, color: p.autoRotate ? palette.goldSoft : palette.bone }}>
          <ThreeSixtyIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Reset camera">
        <IconButton size="small" onClick={p.onReset} aria-label="Reset camera" sx={btn}>
          <RestartAltIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={p.fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
        <IconButton size="small" onClick={p.onToggleFullscreen} aria-label={p.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} sx={btn}>
          {p.fullscreen ? <FullscreenExitIcon fontSize="small" /> : <FullscreenIcon fontSize="small" />}
        </IconButton>
      </Tooltip>
    </Stack>
  </Box>
);

export default ViewerToolbar;
