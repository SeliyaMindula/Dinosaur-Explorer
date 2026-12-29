import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Chip, Divider, IconButton, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import ThreeSixtyIcon from '@mui/icons-material/ThreeSixty';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ExploreIcon from '@mui/icons-material/Explore';
import SettingsPanel from './SettingsPanel';
import { WorldStore } from '../worldStore';
import type { Dinosaur } from '../../../lib/dinosaurs';
import { palette, fonts } from '../../../theme';

const panel = {
  backgroundColor: alpha(palette.midnight, 0.86),
  backdropFilter: 'blur(14px)',
  border: `1px solid ${alpha(palette.bone, 0.1)}`,
  borderRadius: 1,
};

const Key: React.FC<{ k: string; label: string }> = ({ k, label }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
    <Box component="kbd" sx={{ minWidth: 34, textAlign: 'center', px: 0.75, py: 0.25, border: `1px solid ${alpha(palette.bone, 0.35)}`, borderRadius: 0.5, fontFamily: 'inherit', fontSize: '0.78rem', color: palette.bone }}>
      {k}
    </Box>
    <Typography variant="body2" color="text.secondary">
      {label}
    </Typography>
  </Box>
);

export const ControlsHelp: React.FC<{ touch: boolean }> = ({ touch }) =>
  touch ? (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">Left thumb: drag to move</Typography>
      <Typography variant="body2" color="text.secondary">Right side: drag to look around</Typography>
      <Typography variant="body2" color="text.secondary">Buttons: sprint, jump, inspect nearby animals</Typography>
    </Stack>
  ) : (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
      <Key k="W A S D" label="Move" />
      <Key k="Mouse" label="Look around" />
      <Key k="Shift" label="Sprint" />
      <Key k="Space" label="Jump" />
      <Key k="E" label="Inspect dinosaur" />
      <Key k="Esc" label="Release mouse / menu" />
    </Box>
  );

interface IntroProps {
  touch: boolean;
  progress: number;
  loading: boolean;
  onEnter: () => void;
  focusName?: string;
}

/** Entry screen: explains controls, shows loading progress and starts audio on click. */
export const WorldIntro: React.FC<IntroProps> = ({ touch, progress, loading, onEnter, focusName }) => (
  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, background: `radial-gradient(ellipse at center, ${alpha(palette.midnight, 0.55)} 0%, ${alpha(palette.midnight, 0.9)} 100%)` }}>
    <Box sx={{ ...panel, p: { xs: 3, md: 5 }, maxWidth: 560, width: '100%' }} role="dialog" aria-labelledby="world-intro-title">
      <Typography variant="overline" sx={{ color: palette.gold }}>
        Prehistoric World
      </Typography>
      <Typography id="world-intro-title" sx={{ fontFamily: fonts.display, fontSize: { xs: '2.2rem', md: '3rem' }, lineHeight: 1.05, mb: 2 }}>
        The Prehistoric Forest
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3, lineHeight: 1.7 }}>
        {focusName ? `You'll start near the ${focusName} habitat. ` : ''}Explore a conifer forest cut by a slow river. Animals react to you — some flee, some get curious. Approach and inspect them to learn more.
      </Typography>
      <ControlsHelp touch={touch} />
      <Box sx={{ mt: 4 }}>
        {loading ? (
          <Box role="status" aria-live="polite">
            <Typography variant="caption" color="text.secondary">
              Loading the forest… {Math.round(progress)}%
            </Typography>
            <LinearProgress variant="determinate" value={progress} sx={{ mt: 1 }} />
          </Box>
        ) : (
          <Button variant="contained" size="large" fullWidth startIcon={<ExploreIcon />} onClick={onEnter} autoFocus>
            Enter the forest
          </Button>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, textAlign: 'center' }}>
          Sound starts when you enter. You can mute it from the menu.
        </Typography>
      </Box>
      <Button component={RouterLink} to="/" color="inherit" size="small" sx={{ mt: 2, color: 'text.secondary' }}>
        ← Back to the site
      </Button>
    </Box>
  </Box>
);

interface PauseProps {
  store: WorldStore;
  touch: boolean;
  onResume: () => void;
}

export const PauseMenu: React.FC<PauseProps> = ({ store, touch, onResume }) => (
  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, backgroundColor: alpha(palette.midnight, 0.55) }}>
    <Box sx={{ ...panel, p: { xs: 3, md: 4 }, maxWidth: 520, width: '100%', maxHeight: '92vh', overflowY: 'auto' }} role="dialog" aria-labelledby="pause-title">
      <Typography id="pause-title" sx={{ fontFamily: fonts.display, fontSize: '2rem', mb: 2 }}>
        Paused
      </Typography>
      <Button variant="contained" fullWidth size="large" onClick={onResume} autoFocus sx={{ mb: 3 }}>
        Resume exploring
      </Button>
      <SettingsPanel store={store} />
      <Divider sx={{ my: 3 }} />
      <Typography variant="overline" color="text.secondary">
        Controls
      </Typography>
      <Box sx={{ mt: 1, mb: 3 }}>
        <ControlsHelp touch={touch} />
      </Box>
      <Stack direction="row" spacing={1}>
        <Button component={RouterLink} to="/encyclopedia" variant="outlined" color="inherit" fullWidth>
          Encyclopedia
        </Button>
        <Button component={RouterLink} to="/" variant="outlined" color="inherit" fullWidth>
          Exit to home
        </Button>
      </Stack>
    </Box>
  </Box>
);

interface InspectProps {
  dino: Dinosaur;
  onReturn: () => void;
  onOpenViewer: () => void;
}

/** Field notes shown when the player inspects an animal. Never forced; always dismissible. */
export const InspectPanel: React.FC<InspectProps> = ({ dino, onReturn, onOpenViewer }) => (
  <Box
    role="dialog"
    aria-labelledby="inspect-title"
    sx={{
      ...panel,
      position: 'absolute',
      right: { xs: 8, md: 24 },
      left: { xs: 8, md: 'auto' },
      bottom: { xs: 8, md: 'auto' },
      top: { md: '50%' },
      transform: { md: 'translateY(-50%)' },
      width: { md: 400 },
      maxHeight: { xs: '62vh', md: '84vh' },
      overflowY: 'auto',
      p: 3,
      animation: 'panelIn 0.4s ease-out',
      '@keyframes panelIn': { from: { opacity: 0 }, to: { opacity: 1 } },
    }}
  >
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
      <Box>
        <Typography variant="overline" sx={{ color: palette.gold }}>
          Field notes · {dino.period}
        </Typography>
        <Typography id="inspect-title" sx={{ fontFamily: fonts.display, fontSize: '2.2rem', lineHeight: 1.05 }}>
          {dino.name}
        </Typography>
      </Box>
      <IconButton aria-label="Return to exploration" onClick={onReturn} sx={{ mt: -0.5, mr: -1 }}>
        <CloseIcon />
      </IconButton>
    </Stack>
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ my: 2 }}>
      <Chip size="small" label={dino.diet} variant="outlined" />
      <Chip size="small" label={`Height ${dino.height}`} variant="outlined" />
      <Chip size="small" label={`Weight ${dino.weight}`} variant="outlined" />
      {dino.speed && <Chip size="small" label={`Speed ${dino.speed}`} variant="outlined" />}
    </Stack>
    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2 }}>
      {dino.description}
    </Typography>
    {dino.habitat && (
      <Typography variant="body2" sx={{ mb: 2 }}>
        <Box component="span" sx={{ color: 'text.secondary' }}>
          Fossils found in:{' '}
        </Box>
        {dino.habitat}
      </Typography>
    )}
    {dino.funFacts?.[0] && (
      <Box sx={{ p: 1.5, mb: 2.5, borderLeft: `2px solid ${palette.gold}`, backgroundColor: alpha(palette.bone, 0.04) }}>
        <Typography variant="body2">{dino.funFacts[0]}</Typography>
      </Box>
    )}
    <Stack spacing={1}>
      {dino.model && (
        <Button variant="contained" startIcon={<ThreeSixtyIcon />} onClick={onOpenViewer}>
          360° model inspection
        </Button>
      )}
      <Button component={RouterLink} to={`/dinosaurs/${dino.slug}`} variant="outlined" color="inherit" startIcon={<MenuBookIcon />}>
        Open encyclopedia profile
      </Button>
      <Button color="inherit" onClick={onReturn} sx={{ color: 'text.secondary' }}>
        Return to exploration {/* keyboard hint */}
        <Box component="span" sx={{ ml: 1, opacity: 0.6, display: { xs: 'none', md: 'inline' } }}>
          (E)
        </Box>
      </Button>
    </Stack>
  </Box>
);
