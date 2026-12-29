import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { palette } from '../theme';

interface PageHeaderProps {
  overline?: string;
  title: string;
  subtitle?: React.ReactNode;
  image?: string;
  children?: React.ReactNode;
}

/** Atmospheric page header used by the inner pages. */
const PageHeader: React.FC<PageHeaderProps> = ({ overline, title, subtitle, image, children }) => (
  <Box
    component="header"
    sx={{
      position: 'relative',
      pt: { xs: 14, md: 18 },
      pb: { xs: 6, md: 8 },
      overflow: 'hidden',
      background: `radial-gradient(ellipse at 70% 0%, ${alpha(palette.moss, 0.55)} 0%, transparent 60%), linear-gradient(180deg, ${palette.forestDeep} 0%, ${palette.midnight} 100%)`,
    }}
  >
    {image && (
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 35%',
          opacity: 0.22,
          filter: 'saturate(0.6)',
          maskImage: 'linear-gradient(180deg, black 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, black 0%, transparent 100%)',
        }}
      />
    )}
    <Container maxWidth="xl" sx={{ position: 'relative' }}>
      {overline && (
        <Typography variant="overline" sx={{ color: palette.gold, display: 'block', mb: 1 }}>
          {overline}
        </Typography>
      )}
      <Typography variant="h1" sx={{ fontSize: { xs: '2.6rem', md: '4rem' }, mb: subtitle ? 2 : 0 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="h6" component="p" color="text.secondary" sx={{ fontWeight: 400, maxWidth: 720, lineHeight: 1.6 }}>
          {subtitle}
        </Typography>
      )}
      {children}
    </Container>
  </Box>
);

export default PageHeader;
