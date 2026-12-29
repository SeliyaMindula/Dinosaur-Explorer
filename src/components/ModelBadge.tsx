import React from 'react';
import { Box, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ViewInArIcon from '@mui/icons-material/ViewInAr';
import { palette } from '../theme';

/** Small indicator that a real GLB model exists for a dinosaur. */
const ModelBadge: React.FC<{ available: boolean; compact?: boolean }> = ({ available, compact }) => {
  if (!available) return null;
  return (
    <Tooltip title="Interactive 3D model available">
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          px: compact ? 0.75 : 1,
          py: 0.25,
          borderRadius: 1,
          fontSize: '0.7rem',
          fontWeight: 600,
          letterSpacing: '0.08em',
          color: palette.goldSoft,
          backgroundColor: alpha(palette.midnight, 0.72),
          border: `1px solid ${alpha(palette.gold, 0.45)}`,
          backdropFilter: 'blur(6px)',
        }}
      >
        <ViewInArIcon sx={{ fontSize: '0.95rem' }} />
        {!compact && '3D'}
      </Box>
    </Tooltip>
  );
};

export default ModelBadge;
