import React, { Suspense, lazy, useMemo } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Box, Button, CircularProgress, Container, Typography } from '@mui/material';
import Dino from '../Dino';
import { isWebGLAvailable, parseQuality } from '../lib/device';
import { getDinosaur } from '../lib/dinosaurs';
import { HABITATS } from '../three/world/worldConfig';
import { ThreeErrorBoundary } from '../three/viewer/ErrorFallback';
import { palette } from '../theme';
import { usePageMeta } from '../seo/usePageMeta';
import { worldMeta } from '../seo/meta';

/** The whole 3D world (three.js, models, audio) is code-split and only fetched here. */
const WorldExperience = lazy(() => import('../three/world/WorldExperience'));

/** 2D fallback when WebGL is missing or the 3D world crashes. */
const WorldFallback: React.FC<{ reason: string }> = ({ reason }) => {
  const residents = HABITATS.map((h) => getDinosaur(h.slug)).filter(Boolean);
  return (
    <Box sx={{ position: 'absolute', inset: 0, overflowY: 'auto', backgroundColor: palette.midnight }}>
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography variant="overline" color="primary">
          Prehistoric World
        </Typography>
        <Typography variant="h2" sx={{ mb: 2 }}>
          The 3D world isn't available on this device
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 640 }}>
          {reason} You can still meet the residents of the Prehistoric Forest below, or browse the full encyclopedia.
        </Typography>
        <Button component={RouterLink} to="/encyclopedia" variant="contained" sx={{ mb: 5 }}>
          Open the encyclopedia
        </Button>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {residents.map((d) => (
            <Dino key={d!.slug} dinoInfo={d!} />
          ))}
        </Box>
        <Button component={RouterLink} to="/" color="inherit" sx={{ mt: 5 }}>
          ← Back to home
        </Button>
      </Container>
    </Box>
  );
};

const Loading = () => (
  <Box role="status" sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: palette.midnight }}>
    <CircularProgress size={28} />
    <Typography variant="overline" color="text.secondary">
      Preparing the Prehistoric World
    </Typography>
  </Box>
);

const WorldPage: React.FC = () => {
  usePageMeta(worldMeta());
  const [params] = useSearchParams();
  const focus = params.get('focus');
  const quality = parseQuality(params.get('quality'));
  const webgl = useMemo(() => isWebGLAvailable(), []);

  if (!webgl) return <WorldFallback reason="Your browser or device does not support WebGL, which the 3D world needs." />;

  return (
    <ThreeErrorBoundary fallback={() => <WorldFallback reason="Something went wrong while starting the 3D world." />}>
      <Suspense fallback={<Loading />}>
        <WorldExperience focus={focus} quality={quality} />
      </Suspense>
    </ThreeErrorBoundary>
  );
};

export default WorldPage;
