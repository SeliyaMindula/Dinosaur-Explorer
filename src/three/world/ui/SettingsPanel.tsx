import React from 'react';
import { Box, FormControlLabel, Slider, Stack, Switch, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useWorldState, WorldStore } from '../worldStore';
import type { QualityLevel } from '../../../lib/device';

const VolumeRow: React.FC<{ label: string; value: number; onChange: (v: number) => void; disabled?: boolean }> = ({ label, value, onChange, disabled }) => (
  <Box>
    <Typography variant="caption" color="text.secondary" id={`vol-${label}`}>
      {label}
    </Typography>
    <Slider size="small" value={Math.round(value * 100)} onChange={(_, v) => onChange((v as number) / 100)} disabled={disabled} aria-labelledby={`vol-${label}`} valueLabelDisplay="auto" />
  </Box>
);

/** Graphics quality and audio mixer controls. */
const SettingsPanel: React.FC<{ store: WorldStore }> = ({ store }) => {
  const audio = useWorldState(store, (s) => s.audio);
  const quality = useWorldState(store, (s) => s.quality);
  const setAudio = (patch: Partial<typeof audio>) => store.set({ audio: { ...audio, ...patch } });

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" color="text.secondary">
          Graphics quality
        </Typography>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          value={quality}
          onChange={(_, v: QualityLevel | null) => v && store.set({ quality: v, autoQuality: false, notice: null })}
          aria-label="Graphics quality"
          sx={{ mt: 0.5, '& .MuiToggleButton-root': { textTransform: 'none' } }}
        >
          <ToggleButton value="low">Low</ToggleButton>
          <ToggleButton value="medium">Medium</ToggleButton>
          <ToggleButton value="high">High</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
          Affects resolution, shadows, terrain detail and draw distance. Resolution adapts automatically to keep the frame rate smooth, and until you pick a level here the world also lowers it on slow devices.
        </Typography>
      </Box>
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="overline" color="text.secondary">
            Audio
          </Typography>
          <FormControlLabel control={<Switch size="small" checked={audio.muted} onChange={(e) => setAudio({ muted: e.target.checked })} />} label={<Typography variant="body2">Mute</Typography>} />
        </Stack>
        <VolumeRow label="Master" value={audio.master} onChange={(v) => setAudio({ master: v })} disabled={audio.muted} />
        <VolumeRow label="Ambience" value={audio.ambient} onChange={(v) => setAudio({ ambient: v })} disabled={audio.muted} />
        <VolumeRow label="Effects" value={audio.effects} onChange={(v) => setAudio({ effects: v })} disabled={audio.muted} />
      </Box>
    </Stack>
  );
};

export default SettingsPanel;
