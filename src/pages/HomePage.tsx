import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, CardActionArea, Container, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ExploreIcon from '@mui/icons-material/Explore';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import Dino from '../Dino';
import DinoImage from '../components/DinoImage';
import ModelBadge from '../components/ModelBadge';
import { getAllDinosaurs, getDatasetStats, getFeaturedDinosaur, getModelledDinosaurs, sizeStat } from '../lib/dinosaurs';
import { palette } from '../theme';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { usePageMeta } from '../seo/usePageMeta';
import { homeMeta } from '../seo/meta';
import { SITE_IMAGES } from '../lib/images';
import ImageCredit from '../components/ImageCredit';

const SectionTitle: React.FC<{ overline: string; title: string; action?: React.ReactNode }> = ({ overline, title, action }) => (
  <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ mb: 4 }} spacing={2}>
    <Box>
      <Typography variant="overline" sx={{ color: palette.gold }}>
        {overline}
      </Typography>
      <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.75rem' } }}>
        {title}
      </Typography>
    </Box>
    {action}
  </Stack>
);

const HomePage: React.FC = () => {
  usePageMeta(homeMeta());
  const reducedMotion = usePrefersReducedMotion();
  const featured = getFeaturedDinosaur();
  const stats = getDatasetStats();
  const modelled = getModelledDinosaurs();
  const all = getAllDinosaurs();
  const featuredCards = modelled.filter((d) => d.slug !== featured.slug).slice(0, 4);

  return (
    <>
      {/* Hero */}
      <Box
        component="section"
        aria-labelledby="hero-title"
        sx={{ position: 'relative', minHeight: { xs: '92vh', md: '100vh' }, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: '-4%',
            backgroundImage: { xs: `url(${SITE_IMAGES.homeHero.small})`, md: `url(${SITE_IMAGES.homeHero.large})` },
            backgroundSize: 'cover',
            backgroundPosition: 'center 30%',
            filter: 'saturate(0.9) contrast(1.04) brightness(0.88)',
            animation: reducedMotion ? 'none' : 'heroDrift 28s ease-in-out infinite alternate',
            '@keyframes heroDrift': { from: { transform: 'scale(1.02) translate3d(0,0,0)' }, to: { transform: 'scale(1.1) translate3d(-1.5%, -1%, 0)' } },
          }}
        />
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(90deg, ${alpha(palette.midnight, 0.92)} 0%, ${alpha(palette.midnight, 0.55)} 45%, ${alpha(palette.midnight, 0.15)} 100%), linear-gradient(0deg, ${palette.midnight} 0%, transparent 45%)`,
          }}
        />
        <Container maxWidth="xl" sx={{ position: 'relative', pb: { xs: 8, md: 12 } }}>
          <Typography variant="overline" sx={{ color: palette.gold, display: 'block', mb: 2 }}>
            Apatosaurus beneath the conifers · rendered in the Prehistoric World
          </Typography>
          <Typography id="hero-title" variant="h1" component="h1" sx={{ fontSize: { xs: '3rem', sm: '4rem', md: '5.5rem' }, maxWidth: 900, mb: 3 }}>
            Dinosaur Explorer
          </Typography>
          <Typography variant="h6" component="p" sx={{ fontWeight: 400, maxWidth: 560, color: alpha(palette.bone, 0.82), lineHeight: 1.6, mb: 5 }}>
            Discover the fascinating world of prehistoric creatures. Study {stats.total} species in the encyclopedia, inspect them in 3D, then walk among them in a living prehistoric forest.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button component={RouterLink} to="/world" size="large" variant="contained" startIcon={<ExploreIcon />} sx={{ py: 1.5, px: 3 }}>
              Explore Prehistoric World
            </Button>
            <Button component={RouterLink} to="/encyclopedia" size="large" variant="outlined" color="inherit" startIcon={<MenuBookIcon />} sx={{ py: 1.5, px: 3 }}>
              Discover Dinosaurs
            </Button>
          </Stack>
        </Container>
      </Box>

      {/* Stats from the actual dataset */}
      <Container maxWidth="xl" component="section" aria-label="Collection statistics">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
            borderTop: `1px solid ${alpha(palette.bone, 0.1)}`,
            borderBottom: `1px solid ${alpha(palette.bone, 0.1)}`,
            py: 4,
            gap: 3,
          }}
        >
          {[
            { value: stats.total, label: 'Species in the encyclopedia' },
            { value: stats.periods.length, label: 'Geological periods' },
            { value: stats.diets.length, label: 'Diet types' },
            { value: stats.withModels, label: 'Interactive 3D models' },
          ].map((s) => (
            <Box key={s.label}>
              <Typography sx={{ fontFamily: 'inherit', fontSize: { xs: '2.4rem', md: '3rem' }, fontWeight: 300, color: palette.goldSoft, lineHeight: 1 }}>{s.value}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {s.label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Container>

      {/* Featured dinosaur */}
      <Container maxWidth="xl" component="section" sx={{ mt: { xs: 8, md: 12 } }} aria-labelledby="featured-title">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' }, gap: { xs: 4, md: 8 }, alignItems: 'center' }}>
          <Box sx={{ position: 'relative', borderRadius: 1, overflow: 'hidden' }}>
            <DinoImage src={featured.imageUrl} name={featured.name} height={{ xs: 260, md: 440 }} sizes="(max-width: 900px) 100vw, 50vw" />
            <ImageCredit src={featured.imageUrl} />
            <Box sx={{ position: 'absolute', top: 16, left: 16 }}>
              <ModelBadge available={!!featured.model} />
            </Box>
          </Box>
          <Box>
            <Typography variant="overline" sx={{ color: palette.gold }}>
              Dinosaur of the day
            </Typography>
            <Typography id="featured-title" variant="h2" sx={{ mb: 2 }}>
              {featured.name}
            </Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.8, mb: 3 }}>
              {featured.description}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', justifyContent: 'start', columnGap: 5, rowGap: 1, mb: 4 }}>
              {[
                ['Period', featured.period],
                ['Diet', featured.diet],
                [sizeStat(featured).label, sizeStat(featured).value],
              ].map(([k, v]) => (
                <Box key={k}>
                  <Typography variant="caption" color="text.secondary">
                    {k}
                  </Typography>
                  <Typography sx={{ fontWeight: 600 }}>{v}</Typography>
                </Box>
              ))}
            </Box>
            <Button component={RouterLink} to={`/dinosaurs/${featured.slug}`} variant="contained">
              {featured.model ? 'Inspect in 3D' : 'View profile'}
            </Button>
          </Box>
        </Box>
      </Container>

      {/* Featured cards */}
      {featuredCards.length > 0 && (
        <Container maxWidth="xl" component="section" sx={{ mt: { xs: 10, md: 14 } }} aria-label="Dinosaurs with 3D models">
          <SectionTitle
            overline="Now in 3D"
            title="Meet the residents of the forest"
            action={
              <Button component={RouterLink} to="/encyclopedia?models=1" color="inherit" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                View all
              </Button>
            }
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 3 }}>
            {featuredCards.map((d) => (
              <Dino key={d.slug} dinoInfo={d} />
            ))}
          </Box>
        </Container>
      )}

      {/* Periods */}
      <Container maxWidth="xl" component="section" sx={{ mt: { xs: 10, md: 14 } }} aria-label="Geological periods">
        <SectionTitle overline="Deep time" title="Explore by period" />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' }, gap: 2 }}>
          {stats.periods.map((p) => {
            const sample = all.find((d) => d.period === p.period);
            return (
              <Card key={p.period} sx={{ position: 'relative', overflow: 'hidden', '&:hover': { borderColor: alpha(palette.gold, 0.4) } }}>
                <CardActionArea component={RouterLink} to={`/encyclopedia?period=${encodeURIComponent(p.period)}`} sx={{ height: '100%' }}>
                  {sample && <DinoImage src={sample.imageUrl} name={sample.name} height={150} sx={{ opacity: 0.55, filter: 'saturate(0.6)' }} />}
                  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', p: 2, background: `linear-gradient(0deg, ${palette.night} 10%, transparent 100%)` }}>
                    <Typography variant="h5" sx={{ fontSize: '1.3rem' }}>
                      {p.period}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {p.count} species
                    </Typography>
                  </Box>
                </CardActionArea>
              </Card>
            );
          })}
        </Box>
      </Container>

      {/* Diets */}
      <Container maxWidth="xl" component="section" sx={{ mt: { xs: 8, md: 10 } }} aria-label="Diet categories">
        <SectionTitle overline="Ecology" title="Browse by diet" />
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          {stats.diets.map((d) => (
            <Button key={d.diet} component={RouterLink} to={`/encyclopedia?diet=${encodeURIComponent(d.diet)}`} variant="outlined" color="inherit" sx={{ py: 1.5, px: 3 }}>
              {d.diet}
              <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1.5 }}>
                {d.count}
              </Typography>
            </Button>
          ))}
        </Stack>
      </Container>

      {/* World CTA */}
      <Container maxWidth="xl" component="section" sx={{ mt: { xs: 10, md: 14 } }} aria-label="Prehistoric World">
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 1,
            border: `1px solid ${alpha(palette.gold, 0.2)}`,
            p: { xs: 4, md: 8 },
            background: `linear-gradient(100deg, ${palette.forestDeep} 0%, ${alpha(palette.forest, 0.6)} 60%, transparent 100%), url(${SITE_IMAGES.worldHero.large}) center / cover`,
          }}
        >
          <Typography variant="overline" sx={{ color: palette.gold }}>
            First-person exploration
          </Typography>
          <Typography variant="h2" sx={{ mb: 2, maxWidth: 640 }}>
            Step into the prehistoric forest
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 520, mb: 4, lineHeight: 1.7 }}>
            Walk beneath the canopy, follow the river and observe {modelled.length} species going about their day. Approach quietly and press E to study them.
          </Typography>
          <Button component={RouterLink} to="/world" variant="contained" size="large" startIcon={<ExploreIcon />}>
            Enter the world
          </Button>
        </Box>
      </Container>
    </>
  );
};

export default HomePage;
