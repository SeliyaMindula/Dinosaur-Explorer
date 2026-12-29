import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Link, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { palette, fonts } from '../../theme';
import { NAV_ITEMS } from './SiteHeader';

const SiteFooter: React.FC = () => (
  <Box component="footer" sx={{ borderTop: `1px solid ${alpha(palette.bone, 0.08)}`, py: 6, mt: 10, backgroundColor: palette.midnight }}>
    <Container maxWidth="xl">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} justifyContent="space-between">
        <Box>
          <Typography sx={{ fontFamily: fonts.display, fontSize: '1.4rem', mb: 1 }}>Dinosaur Explorer</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
            Discover the fascinating world of prehistoric creatures — an encyclopedia and an explorable prehistoric forest.
          </Typography>
        </Box>
        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap component="nav" aria-label="Footer">
          {NAV_ITEMS.map((n) => (
            <Link key={n.to} component={RouterLink} to={n.to} underline="hover" color="text.secondary" variant="body2">
              {n.label}
            </Link>
          ))}
        </Stack>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 4, opacity: 0.7 }}>
        3D dinosaur models by Quaternius (CC0). Measurements are estimates taken from the dataset and may vary between scientific sources.
      </Typography>
    </Container>
  </Box>
);

export default SiteFooter;
