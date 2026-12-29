import React from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Avatar, Box, Button, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import { useCompare, MAX_COMPARE } from '../compare/CompareContext';
import { getDinosaur } from '../lib/dinosaurs';
import { palette } from '../theme';
import { optimizedImageUrl } from '../lib/images';

/** Floating tray listing dinosaurs selected for comparison. */
const CompareTray: React.FC = () => {
  const { selected, remove, clear } = useCompare();
  const { pathname } = useLocation();
  if (selected.length === 0 || pathname === '/compare') return null;
  const dinos = selected.map(getDinosaur).filter(Boolean);

  return (
    <Paper
      elevation={0}
      role="region"
      aria-label="Comparison selection"
      sx={{
        position: 'fixed',
        bottom: { xs: 12, md: 24 },
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        px: 2,
        py: 1.25,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        backgroundColor: alpha(palette.midnight, 0.92),
        backdropFilter: 'blur(12px)',
        border: `1px solid ${alpha(palette.gold, 0.3)}`,
        maxWidth: 'calc(100vw - 24px)',
      }}
    >
      <Stack direction="row" spacing={1}>
        {dinos.map((d) => (
          <Tooltip key={d!.slug} title={`Remove ${d!.name}`}>
            <Box sx={{ position: 'relative' }}>
              <Avatar src={optimizedImageUrl(d!.imageUrl, 120)} alt={d!.name} sx={{ width: 36, height: 36 }} />
              <IconButton
                size="small"
                aria-label={`Remove ${d!.name} from comparison`}
                onClick={() => remove(d!.slug)}
                sx={{ position: 'absolute', top: -8, right: -8, p: 0.2, backgroundColor: palette.night, '&:hover': { backgroundColor: palette.forest } }}
              >
                <CloseIcon sx={{ fontSize: 12 }} />
              </IconButton>
            </Box>
          </Tooltip>
        ))}
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' }, whiteSpace: 'nowrap' }}>
        {selected.length}/{MAX_COMPARE} selected
      </Typography>
      <Button component={RouterLink} to="/compare" variant="contained" size="small" disabled={selected.length < 2}>
        Compare
      </Button>
      <Button size="small" color="inherit" onClick={clear} sx={{ color: 'text.secondary' }}>
        Clear
      </Button>
    </Paper>
  );
};

export default CompareTray;
