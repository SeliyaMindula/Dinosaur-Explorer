import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Stack,
  Divider,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import ScaleIcon from '@mui/icons-material/Scale';
import HeightIcon from '@mui/icons-material/Height';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import PsychologyIcon from '@mui/icons-material/Psychology';
import CloseIcon from '@mui/icons-material/Close';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import CheckIcon from '@mui/icons-material/Check';
import DinoImage from './components/DinoImage';
import ModelBadge from './components/ModelBadge';
import { Dinosaur, DinoInfo, getDinosaur, sizeStat, toSlug } from './lib/dinosaurs';
import { useCompare } from './compare/CompareContext';
import { palette } from './theme';

export type { DinoInfo };

interface DinoProps {
  dinoInfo: DinoInfo | Dinosaur;
}

/** Colour used for diet accents across the app. */
export function dietColor(diet: string): string {
  switch (diet) {
    case 'Carnivore':
      return palette.ember;
    case 'Herbivore':
      return palette.fern;
    case 'Omnivore':
      return palette.gold;
    default:
      return palette.stone;
  }
}

const Stat: React.FC<{ icon: React.ReactNode; label: string; value?: string }> = ({ icon, label, value }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
    <Box sx={{ color: palette.gold, display: 'flex' }}>{icon}</Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {value || 'Not recorded'}
      </Typography>
    </Box>
  </Box>
);

/**
 * Dinosaur card with a quick-view ("See More") dialog.
 * Preserves every field the original card and modal displayed.
 */
const Dino: React.FC<DinoProps> = ({ dinoInfo }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const dino = 'slug' in dinoInfo ? dinoInfo : getDinosaur(toSlug(dinoInfo.name));
  const size = sizeStat(dinoInfo);
  const slug = dino?.slug ?? toSlug(dinoInfo.name);
  const image = dino?.imageUrl ?? dinoInfo.image;
  const hasModel = !!dino?.model;
  const { isSelected, toggle, isFull } = useCompare();
  const selected = isSelected(slug);
  const accent = dietColor(dinoInfo.diet);

  return (
    <>
      <Card
        component="article"
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          '&:hover': { borderColor: alpha(palette.gold, 0.4) },
          '&:hover .dino-card-img': { transform: 'scale(1.04)' },
        }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden' }}>
          <RouterLink to={`/dinosaurs/${slug}`} aria-label={`Open ${dinoInfo.name} profile`}>
            <DinoImage
              className="dino-card-img"
              src={image}
              name={dinoInfo.name}
              height={210}
              sx={{ transition: 'transform 0.6s ease' }}
            />
          </RouterLink>
          <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `linear-gradient(180deg, transparent 45%, ${alpha(palette.night, 0.95)} 100%)` }} />
          <Box sx={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 1 }}>
            <ModelBadge available={hasModel} />
          </Box>
          <Tooltip title={selected ? 'Remove from comparison' : isFull ? 'Comparison is full (max 4)' : 'Add to comparison'}>
            <span style={{ position: 'absolute', top: 8, right: 8 }}>
              <IconButton
                size="small"
                aria-pressed={selected}
                aria-label={selected ? `Remove ${dinoInfo.name} from comparison` : `Add ${dinoInfo.name} to comparison`}
                disabled={!selected && isFull}
                onClick={() => toggle(slug)}
                sx={{
                  backgroundColor: alpha(palette.midnight, 0.7),
                  border: `1px solid ${alpha(selected ? palette.gold : palette.bone, 0.35)}`,
                  color: selected ? palette.gold : palette.bone,
                  '&:hover': { backgroundColor: alpha(palette.midnight, 0.9) },
                }}
              >
                {selected ? <CheckIcon fontSize="small" /> : <CompareArrowsIcon fontSize="small" />}
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        <CardContent sx={{ p: 2.5, pt: 1.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="overline" sx={{ color: palette.gold }}>
            {dinoInfo.period}
          </Typography>
          <Typography variant="h4" component="h2" sx={{ lineHeight: 1.1, mb: 1.5 }}>
            {dinoInfo.name}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Chip
              icon={<RestaurantIcon sx={{ color: `${accent} !important`, fontSize: '1rem' }} />}
              label={dinoInfo.diet}
              size="small"
              variant="outlined"
              sx={{ borderColor: alpha(accent, 0.6) }}
            />
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mb: 2 }}>
            <Stat icon={<HeightIcon fontSize="small" />} label={size.label} value={size.value} />
            <Stat icon={<ScaleIcon fontSize="small" />} label="Weight" value={dinoInfo.weight} />
          </Box>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ lineHeight: 1.6, mb: 2.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            {dinoInfo.description}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: 'auto' }}>
            <Button variant="outlined" color="inherit" onClick={() => setModalOpen(true)} sx={{ flex: 1 }}>
              See More
            </Button>
            <Button component={RouterLink} to={`/dinosaurs/${slug}`} variant="contained" sx={{ flex: 1 }}>
              Profile
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="md" fullWidth fullScreen={fullScreen} aria-labelledby={`dino-dialog-${slug}`}>
        <DialogTitle id={`dino-dialog-${slug}`} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, pr: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="h3" component="span">
              {dinoInfo.name}
            </Typography>
            <Chip icon={<AccessTimeIcon />} label={dinoInfo.period} size="small" variant="outlined" />
            <ModelBadge available={hasModel} />
          </Box>
          <IconButton aria-label="Close" onClick={() => setModalOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4, mb: 4 }}>
            <Box sx={{ flex: 1, borderRadius: 1, overflow: 'hidden' }}>
              <DinoImage src={image} name={dinoInfo.name} height={{ xs: 220, sm: 300 }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Chip
                icon={<RestaurantIcon sx={{ color: `${accent} !important` }} />}
                label={dinoInfo.diet}
                variant="outlined"
                sx={{ mb: 2, borderColor: alpha(accent, 0.6) }}
              />
              <Typography variant="h5" sx={{ mb: 1 }}>
                About {dinoInfo.name}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7, mb: 3 }}>
                {dinoInfo.description}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <Stat icon={<HeightIcon />} label={size.label} value={size.value} />
                <Stat icon={<ScaleIcon />} label="Weight" value={dinoInfo.weight} />
                <Stat icon={<LocationOnIcon />} label="Habitat" value={dinoInfo.habitat} />
                <Stat icon={<SpeedIcon />} label="Speed" value={dinoInfo.speed} />
              </Box>
            </Box>
          </Box>

          <Divider sx={{ mb: 3 }} />

          <Box sx={{ mb: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <PsychologyIcon sx={{ color: palette.gold }} />
              <Typography variant="h5">Discovery</Typography>
            </Box>
            <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
              {dinoInfo.discovery || 'Not recorded'}
            </Typography>
          </Box>

          {dinoInfo.funFacts && dinoInfo.funFacts.length > 0 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 2 }}>
                Fun Facts About {dinoInfo.name}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}>
                {dinoInfo.funFacts.map((fact, index) => (
                  <Box key={index} sx={{ p: 2, borderLeft: `2px solid ${palette.gold}`, backgroundColor: alpha(palette.bone, 0.03) }}>
                    <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                      {fact}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setModalOpen(false)} color="inherit">
            Close
          </Button>
          <Button component={RouterLink} to={`/dinosaurs/${slug}`} variant="contained">
            {hasModel ? 'Open profile & 3D model' : 'Open full profile'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default Dino;
