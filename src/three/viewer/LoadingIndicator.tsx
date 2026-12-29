import React from 'react';
import { useProgress } from '@react-three/drei';
import { Box, LinearProgress, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { palette } from '../../theme';

/** DOM overlay showing real loader progress (bytes/items reported by three's LoadingManager). */
const LoadingIndicator: React.FC<{ visible: boolean; label?: string }> = ({ visible, label = 'Loading 3D model' }) => {
  const { progress, active } = useProgress();
  if (!visible) return null;
  const value = active ? progress : Math.max(progress, 5);
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        backgroundColor: alpha(palette.midnight, 0.6),
        pointerEvents: 'none',
      }}
    >
      <Typography variant="overline" sx={{ color: palette.goldSoft }}>
        {label}
      </Typography>
      <Box sx={{ width: 180 }}>
        <LinearProgress variant="determinate" value={value} aria-label={label} />
      </Box>
      <Typography variant="caption" color="text.secondary">
        {Math.round(value)}%
      </Typography>
    </Box>
  );
};

export default LoadingIndicator;
