import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Link, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import PageHeader from '../components/PageHeader';
import { getDatasetStats, getModelledDinosaurs } from '../lib/dinosaurs';
import { palette } from '../theme';
import { WORLD_ASSET_CREDITS } from '../three/world/worldAssets';
import { usePageMeta } from '../seo/usePageMeta';
import { aboutMeta } from '../seo/meta';
import { SITE_IMAGES } from '../lib/images';
import { allImageCredits } from '../lib/images';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Box component="section" sx={{ py: 4, borderTop: `1px solid ${alpha(palette.bone, 0.08)}` }}>
    <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
      {title}
    </Typography>
    <Box sx={{ color: 'text.secondary', lineHeight: 1.8, '& p': { mt: 0, mb: 2 } }}>{children}</Box>
  </Box>
);

const AboutPage: React.FC = () => {
  usePageMeta(aboutMeta());
  const stats = getDatasetStats();
  const modelled = getModelledDinosaurs();
  return (
    <>
      <PageHeader overline="About" title="About Dinosaur Explorer" subtitle="An interactive natural-history companion: a searchable encyclopedia paired with an explorable prehistoric forest." image={SITE_IMAGES.river} />
      <Container maxWidth="md">
        <Section title="The encyclopedia">
          <p>
            The encyclopedia currently holds {stats.total} prehistoric animals across {stats.periods.length} geological periods, from the {stats.periods[0]?.period} to the{' '}
            {stats.periods[stats.periods.length - 1]?.period}. Each record includes period, diet, estimated size and weight, habitat, discovery notes and facts, plus speed where it has been estimated. Newer entries link to the published article they were compiled from; values that have not been published are marked as not documented rather than guessed.
          </p>
          <p>
            A few entries — such as Pterodactyl, Quetzalcoatlus, Plesiosaurus and Mosasaurus — are prehistoric reptiles that lived alongside dinosaurs but are not dinosaurs themselves. They are kept in the
            collection for context.
          </p>
        </Section>
        <Section title="Measurements">
          <p>
            Sizes, weights and speeds are estimates. Palaeontologists revise them as new fossils are found, and published figures vary between sources. Metric values shown on the site are direct
            unit conversions of the recorded values; where a value is missing it is marked as unavailable rather than estimated.
          </p>
        </Section>
        <Section title="3D models">
          <p>
            {modelled.length} species ({modelled.map((d) => d.name).join(', ')}) have interactive, animated 3D models. These are stylised low-poly models by Quaternius, released under CC0, and are
            intended for exploration rather than as accurate scientific reconstructions. Dinosaurs without a model show their reference image instead.
          </p>
          <p>
            Model sources:{' '}
            {modelled.map((d, i) => (
              <React.Fragment key={d.slug}>
                {i > 0 && ', '}
                <Link href={d.model!.credit?.source} target="_blank" rel="noopener noreferrer" color="inherit">
                  {d.name}
                </Link>
              </React.Fragment>
            ))}
            .
          </p>
        </Section>
        {allImageCredits().length > 0 && (
          <Section title="Image credits">
            <p>Most encyclopedia images come with the original dataset. These are used under open licences:</p>
            <Box component="ul" sx={{ mt: 0, mb: 3, pl: 3 }}>
              {allImageCredits().map(({ file, credit }) => (
                <li key={file}>
                  “{credit.description ?? credit.title}” by {credit.author},{' '}
                  <Link href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license" color="inherit">
                    {credit.license}
                  </Link>
                  , via{' '}
                  <Link href={credit.source} target="_blank" rel="noopener noreferrer" color="inherit">
                    Wikimedia Commons
                  </Link>
                  {credit.changes ? ` (${credit.changes.toLowerCase()})` : ''}.
                </li>
              ))}
            </Box>
          </Section>
        )}
        <Section title="The Prehistoric World">
          <p>
            The Prehistoric World is a first-person forest you can explore on desktop (keyboard and mouse) or mobile (touch joystick). Its ambient sound is generated in your browser and starts only after
            you choose to enter.
          </p>
          <p>
            The forest uses photoscanned textures, plants and rocks. The conifers are built in the browser from a bark texture and a generated branch texture. Assets used:
          </p>
          <Box component="ul" sx={{ mt: 0, mb: 3, pl: 3 }}>
            {WORLD_ASSET_CREDITS.map((c) => (
              <li key={c.what}>
                {c.what}:{' '}
                {c.url ? (
                  <Link href={c.url} target="_blank" rel="noopener noreferrer" color="inherit">
                    {c.who}
                  </Link>
                ) : (
                  c.who
                )}{' '}
                ({c.license})
              </li>
            ))}
          </Box>
          <Button component={RouterLink} to="/world" variant="outlined" color="inherit">
            Enter the Prehistoric World
          </Button>
        </Section>
      </Container>
    </>
  );
};

export default AboutPage;
