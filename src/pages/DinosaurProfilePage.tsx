import React, { Suspense, lazy } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Box, Breadcrumbs, Button, Chip, Container, Divider, Link, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ViewInArIcon from '@mui/icons-material/ViewInAr';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ExploreIcon from '@mui/icons-material/Explore';
import ImageIcon from '@mui/icons-material/Image';
import Dino, { dietColor } from '../Dino';
import DinoImage from '../components/DinoImage';
import { getDinosaur, getRelatedDinosaurs, heightInMetres, lengthInMetres, weightInKg } from '../lib/dinosaurs';
import { formatMetric, toKmh } from '../lib/measurements';
import { useCompare } from '../compare/CompareContext';
import { isWorldResident } from '../three/world/worldConfig';
import NotFoundPage from './NotFoundPage';
import { palette } from '../theme';
import { usePageMeta } from '../seo/usePageMeta';
import { dinosaurMeta, notFoundMeta } from '../seo/meta';
import { optimizedImageUrl } from '../lib/images';
import ImageCredit from '../components/ImageCredit';

const DinosaurViewer = lazy(() => import('../three/viewer/DinosaurViewer'));

const Fact: React.FC<{ label: string; value?: string; metric?: string | null; note?: string | null }> = ({ label, value, metric, note }) => (
  <Box sx={{ py: 2, borderBottom: `1px solid ${alpha(palette.bone, 0.08)}` }}>
    <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
      {label}
    </Typography>
    <Typography sx={{ fontWeight: 600, fontSize: '1.05rem' }}>{value || <span style={{ opacity: 0.6 }}>Not recorded</span>}</Typography>
    {metric && (
      <Typography variant="caption" color="text.secondary">
        ≈ {metric}
        {note ? ` · ${note}` : ''}
      </Typography>
    )}
  </Box>
);

const ModelUnavailable: React.FC<{ image: string; name: string }> = ({ image, name }) => (
  <Box sx={{ position: 'relative', height: { xs: 320, md: 460 }, borderRadius: 1, overflow: 'hidden', border: `1px solid ${alpha(palette.bone, 0.08)}` }}>
    <DinoImage src={image} name={name} height="100%" eager />
    <Box
      sx={{
        position: 'absolute',
        left: 12,
        bottom: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        py: 0.75,
        borderRadius: 1,
        backgroundColor: alpha(palette.midnight, 0.85),
        border: `1px solid ${alpha(palette.bone, 0.12)}`,
      }}
    >
      <ImageIcon fontSize="small" sx={{ color: 'text.secondary' }} />
      <Typography variant="caption" color="text.secondary">
        3D model not yet available — showing reference image
      </Typography>
    </Box>
  </Box>
);

const DinosaurProfilePage: React.FC = () => {
  const { slug } = useParams();
  const dino = getDinosaur(slug);
  const { isSelected, toggle, isFull } = useCompare();
  usePageMeta(dino ? dinosaurMeta(dino) : notFoundMeta());
  if (!dino) return <NotFoundPage message="We couldn't find that dinosaur in the encyclopedia." />;

  const related = getRelatedDinosaurs(dino);
  const selected = isSelected(dino.slug);
  const accent = dietColor(dino.diet);

  return (
    <>
      {/* Cinematic header */}
      <Box component="header" sx={{ position: 'relative', pt: { xs: 12, md: 16 }, pb: { xs: 4, md: 6 }, overflow: 'hidden' }}>
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${optimizedImageUrl(dino.imageUrl)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 30%',
            filter: 'blur(28px) saturate(0.6) brightness(0.45)',
            transform: 'scale(1.2)',
          }}
        />
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${alpha(palette.midnight, 0.3)} 0%, ${palette.midnight} 100%)` }} />
        <Container maxWidth="xl" sx={{ position: 'relative' }}>
          <Breadcrumbs aria-label="Breadcrumb" sx={{ mb: 3, '& a': { color: 'text.secondary' } }}>
            <Link component={RouterLink} to="/encyclopedia" underline="hover">
              Encyclopedia
            </Link>
            <Typography color="text.primary" variant="body2">
              {dino.name}
            </Typography>
          </Breadcrumbs>
          <Typography variant="overline" sx={{ color: palette.gold }}>
            {dino.period}
          </Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: '2.8rem', md: '4.5rem' }, mb: 2 }}>
            {dino.name}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
            <Chip label={dino.diet} variant="outlined" sx={{ borderColor: alpha(accent, 0.7) }} />
            {dino.habitat && <Chip label={dino.habitat} variant="outlined" />}
            {dino.model && <Chip icon={<ViewInArIcon />} label="3D model" variant="outlined" sx={{ borderColor: alpha(palette.gold, 0.5), color: palette.goldSoft }} />}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              variant={selected ? 'contained' : 'outlined'}
              color={selected ? 'primary' : 'inherit'}
              startIcon={<CompareArrowsIcon />}
              onClick={() => toggle(dino.slug)}
              disabled={!selected && isFull}
              aria-pressed={selected}
            >
              {selected ? 'Added to comparison' : 'Add to comparison'}
            </Button>
            {isWorldResident(dino.slug) && (
              <Button component={RouterLink} to={`/world?focus=${dino.slug}`} variant="outlined" color="inherit" startIcon={<ExploreIcon />}>
                Find in the Prehistoric World
              </Button>
            )}
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="xl">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.6fr 1fr' }, gap: { xs: 4, lg: 6 } }}>
          {/* Viewer or reference image */}
          <Box component="section" aria-label={dino.model ? '3D model' : 'Reference image'}>
            {dino.model ? (
              <>
                <Suspense fallback={<Box sx={{ height: { xs: 360, md: 520 }, borderRadius: 1, backgroundColor: palette.night }} />}>
                  <DinosaurViewer name={dino.name} model={dino.model} height={{ xs: 380, md: 520 }} />
                </Suspense>
                {dino.model.credit && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    Model: “{dino.model.credit.title}” by {dino.model.credit.author} ({dino.model.credit.license}). Stylised representation, not a scientific reconstruction.{' '}
                    <Link href={dino.model.credit.source} target="_blank" rel="noopener noreferrer" color="inherit">
                      Source
                    </Link>
                  </Typography>
                )}
              </>
            ) : (
              <>
                <ModelUnavailable image={dino.imageUrl} name={dino.name} />
                <ImageCredit src={dino.imageUrl} />
              </>
            )}

            <Box sx={{ mt: 5 }}>
              <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
                About {dino.name}
              </Typography>
              <Typography color="text.secondary" sx={{ lineHeight: 1.85, fontSize: '1.05rem' }}>
                {dino.description}
              </Typography>
            </Box>

            {dino.model && (
              <Box component="figure" sx={{ mt: 4, mx: 0, mb: 0, maxWidth: 760 }}>
                <Box sx={{ borderRadius: 1, overflow: 'hidden' }}>
                  <DinoImage src={dino.imageUrl} name={dino.name} height={{ xs: 240, md: 400 }} sizes="(max-width: 900px) 100vw, 760px" />
                </Box>
                <Box component="figcaption">
                  <ImageCredit src={dino.imageUrl} />
                </Box>
              </Box>
            )}

            <Box sx={{ mt: 5 }}>
              <Typography variant="h4" component="h2" sx={{ mb: 1.5 }}>
                Discovery
              </Typography>
              <Typography color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {dino.discovery || 'No discovery information recorded.'}
              </Typography>
            </Box>

            {dino.funFacts && dino.funFacts.length > 0 && (
              <Box sx={{ mt: 5 }}>
                <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
                  Fun Facts About {dino.name}
                </Typography>
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}>
                  {dino.funFacts.map((fact, i) => (
                    <Box component="li" key={i} sx={{ p: 2, borderLeft: `2px solid ${palette.gold}`, backgroundColor: alpha(palette.bone, 0.03) }}>
                      <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                        {fact}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Box>

          {/* Scientific data */}
          <Box component="aside" aria-label="Scientific data">
            <Box sx={{ position: { lg: 'sticky' }, top: { lg: 96 }, p: 3, borderRadius: 1, border: `1px solid ${alpha(palette.bone, 0.08)}`, backgroundColor: palette.night }}>
              <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
                Field data
              </Typography>
              <Fact label="Geological period" value={dino.period} />
              <Fact label="Diet" value={dino.diet} />
              <Fact label="Height" value={dino.height} metric={formatMetric(heightInMetres(dino), 'm')} note={dino.heightM.note} />
              {dino.length && <Fact label="Length" value={dino.length} metric={formatMetric(lengthInMetres(dino), 'm')} note={dino.lengthM.note} />}
              <Fact label="Weight" value={dino.weight} metric={formatMetric(weightInKg(dino), 'kg')} />
              <Fact label="Top speed" value={dino.speed} metric={formatMetric(toKmh(dino.speedM), 'km/h')} note={dino.speedM.note} />
              <Fact label="Habitat" value={dino.habitat} />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                Values are estimates from the encyclopedia dataset. Metric figures are unit conversions of those values.
              </Typography>
              {dino.source && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Source:{' '}
                  <Link href={dino.source.url} target="_blank" rel="noopener noreferrer" color="inherit">
                    {dino.source.title}
                  </Link>
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        {related.length > 0 && (
          <Box component="section" aria-label="Related dinosaurs" sx={{ mt: 10 }}>
            <Divider sx={{ mb: 5 }} />
            <Typography variant="overline" sx={{ color: palette.gold }}>
              Related species
            </Typography>
            <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
              From the same world
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 3 }}>
              {related.map((d) => (
                <Dino key={d.slug} dinoInfo={d} />
              ))}
            </Box>
          </Box>
        )}
      </Container>
    </>
  );
};

export default DinosaurProfilePage;
