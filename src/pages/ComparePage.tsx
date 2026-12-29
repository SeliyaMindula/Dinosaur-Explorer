import React, { useEffect, useMemo } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Autocomplete, Avatar, Box, Button, Container, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import PageHeader from '../components/PageHeader';
import { Dinosaur, getAllDinosaurs, getDinosaur, heightInMetres, lengthInMetres, weightInKg } from '../lib/dinosaurs';
import { formatMetric, toKmh } from '../lib/measurements';
import { useCompare, MAX_COMPARE } from '../compare/CompareContext';
import { dietColor } from '../Dino';
import { palette } from '../theme';
import { usePageMeta } from '../seo/usePageMeta';
import { compareMeta } from '../seo/meta';
import { optimizedImageUrl, SITE_IMAGES } from '../lib/images';

/** Average adult human height, shown only as a scale reference. */
const HUMAN_HEIGHT_M = 1.75;

const Unavailable = () => (
  <Typography component="span" variant="body2" sx={{ color: alpha(palette.bone, 0.45), fontStyle: 'italic' }}>
    Not available
  </Typography>
);

/** Side-by-side height silhouettes, to scale, with a human reference. */
const ScaleComparison: React.FC<{ dinos: Dinosaur[] }> = ({ dinos }) => {
  const measured = dinos.map((d) => ({ d, h: heightInMetres(d) }));
  const max = Math.max(HUMAN_HEIGHT_M, ...measured.map((m) => m.h ?? 0));
  const CHART_H = 280;
  const px = (m: number) => Math.max(6, (m / max) * CHART_H);

  return (
    <Box component="figure" sx={{ m: 0 }} aria-label="Height scale comparison">
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: { xs: 2, md: 4 }, height: CHART_H + 8, borderBottom: `1px solid ${alpha(palette.bone, 0.3)}`, px: 2, overflowX: 'auto' }}>
        {/* Human reference */}
        <Box sx={{ textAlign: 'center', flex: '0 0 auto' }}>
          <Box aria-hidden sx={{ width: Math.max(4, px(HUMAN_HEIGHT_M) * 0.22), height: px(HUMAN_HEIGHT_M), mx: 'auto', borderRadius: '999px 999px 2px 2px', backgroundColor: alpha(palette.bone, 0.35) }} />
        </Box>
        {measured.map(({ d, h }) => (
          <Box key={d.slug} sx={{ flex: '1 1 0', minWidth: 72, textAlign: 'center' }}>
            {h != null ? (
              <Tooltip title={`${d.name}: ${d.height} (≈ ${formatMetric(h, 'm')})`}>
                <Box
                  sx={{
                    height: px(h),
                    mx: 'auto',
                    maxWidth: 140,
                    borderRadius: '4px 4px 0 0',
                    backgroundImage: `linear-gradient(0deg, ${alpha(dietColor(d.diet), 0.85)}, ${alpha(dietColor(d.diet), 0.35)}), url(${optimizedImageUrl(d.imageUrl, 480)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundBlendMode: 'multiply',
                    border: `1px solid ${alpha(dietColor(d.diet), 0.8)}`,
                  }}
                />
              </Tooltip>
            ) : (
              <Box sx={{ height: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                <Unavailable />
              </Box>
            )}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', gap: { xs: 2, md: 4 }, px: 2, pt: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: '0 0 auto', width: Math.max(4, px(HUMAN_HEIGHT_M) * 0.22), whiteSpace: 'nowrap' }}>
          Human
        </Typography>
        {measured.map(({ d, h }) => (
          <Box key={d.slug} sx={{ flex: '1 1 0', minWidth: 72, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {d.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {h != null ? formatMetric(h, 'm') : '—'}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography component="figcaption" variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
        Heights drawn to scale from the dataset's estimated height values. Human silhouette ≈ {HUMAN_HEIGHT_M} m for reference.
      </Typography>
    </Box>
  );
};

const ComparePage: React.FC = () => {
  usePageMeta(compareMeta());
  const all = useMemo(() => getAllDinosaurs(), []);
  const { selected, set, remove, clear } = useCompare();
  const [params, setParams] = useSearchParams();

  // Shared links (?d=slug,slug) seed the selection once.
  useEffect(() => {
    const fromUrl = (params.get('d') ?? '').split(',').filter((s) => getDinosaur(s));
    if (fromUrl.length) set(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setParams(selected.length ? { d: selected.join(',') } : {}, { replace: true });
  }, [selected, setParams]);

  const dinos = selected.map(getDinosaur).filter((d): d is Dinosaur => !!d);
  const maxWeight = Math.max(1, ...dinos.map((d) => weightInKg(d) ?? 0));

  const rows: { label: string; render: (d: Dinosaur) => React.ReactNode }[] = [
    { label: 'Period', render: (d) => d.period },
    { label: 'Diet', render: (d) => d.diet },
    {
      label: 'Height',
      render: (d) => (heightInMetres(d) != null ? <>{d.height} <Typography component="span" variant="caption" color="text.secondary">≈ {formatMetric(heightInMetres(d), 'm')}{d.heightM.note ? ` · ${d.heightM.note}` : ''}</Typography></> : <Unavailable />),
    },
    {
      label: 'Length',
      render: (d) => (lengthInMetres(d) != null ? <>{d.length} <Typography component="span" variant="caption" color="text.secondary">≈ {formatMetric(lengthInMetres(d), 'm')}</Typography></> : <Unavailable />),
    },
    {
      label: 'Weight',
      render: (d) => {
        const kg = weightInKg(d);
        if (kg == null) return <Unavailable />;
        return (
          <Box>
            {d.weight} <Typography component="span" variant="caption" color="text.secondary">≈ {formatMetric(kg, 'kg')}</Typography>
            <Box sx={{ mt: 0.75, height: 4, borderRadius: 2, backgroundColor: alpha(palette.bone, 0.08) }}>
              <Box sx={{ width: `${(kg / maxWeight) * 100}%`, minWidth: 2, height: '100%', borderRadius: 2, backgroundColor: palette.gold }} />
            </Box>
          </Box>
        );
      },
    },
    { label: 'Top speed', render: (d) => (toKmh(d.speedM) != null ? <>{d.speed} <Typography component="span" variant="caption" color="text.secondary">≈ {formatMetric(toKmh(d.speedM), 'km/h')}</Typography></> : d.speed || <Unavailable />) },
    { label: 'Habitat', render: (d) => d.habitat || <Unavailable /> },
    { label: 'Discovery', render: (d) => d.discovery || <Unavailable /> },
    { label: '3D model', render: (d) => (d.model ? 'Available' : 'Not yet available') },
  ];

  return (
    <>
      <PageHeader
        overline="Compare"
        title="Side by side"
        subtitle={`Compare up to ${MAX_COMPARE} dinosaurs using the measurements recorded in the encyclopedia. Missing values are marked as not available — never estimated.`}
        image={SITE_IMAGES.forest}
      />
      <Container maxWidth="xl">
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 5 }}>
          <Autocomplete
            sx={{ minWidth: 280, flex: '1 1 320px', maxWidth: 480 }}
            options={all.filter((d) => !selected.includes(d.slug))}
            getOptionLabel={(d) => d.name}
            value={null}
            blurOnSelect
            disabled={selected.length >= MAX_COMPARE}
            onChange={(_, d) => d && set([...selected, d.slug])}
            renderOption={(props, d) => (
              <li {...props} key={d.slug}>
                <Avatar src={optimizedImageUrl(d.imageUrl, 120)} alt="" sx={{ width: 28, height: 28, mr: 1.5 }} />
                {d.name}
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto', pl: 2 }}>
                  {d.period}
                </Typography>
              </li>
            )}
            renderInput={(p) => <TextField {...p} label={selected.length >= MAX_COMPARE ? 'Comparison is full' : 'Add a dinosaur'} />}
          />
          {selected.length > 0 && (
            <Button color="inherit" onClick={clear} sx={{ color: 'text.secondary' }}>
              Clear all
            </Button>
          )}
        </Box>

        {dinos.length < 2 ? (
          <Box sx={{ textAlign: 'center', py: 10, border: `1px dashed ${alpha(palette.bone, 0.15)}`, borderRadius: 1 }}>
            <Typography variant="h4" sx={{ mb: 1 }}>
              {dinos.length === 0 ? 'Choose dinosaurs to compare' : 'Add one more dinosaur'}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              Use the search above, or the compare button on any encyclopedia card.
            </Typography>
            <Button component={RouterLink} to="/encyclopedia" variant="outlined" color="inherit">
              Browse the encyclopedia
            </Button>
          </Box>
        ) : (
          <>
            <Box component="section" aria-label="Scale comparison" sx={{ mb: 6 }}>
              <Typography variant="h4" component="h2" sx={{ mb: 3 }}>
                Height to scale
              </Typography>
              <ScaleComparison dinos={dinos} />
            </Box>

            <TableContainer sx={{ border: `1px solid ${alpha(palette.bone, 0.08)}`, borderRadius: 1 }}>
              <Table aria-label="Dinosaur comparison">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 140 }} />
                    {dinos.map((d) => (
                      <TableCell key={d.slug}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar src={optimizedImageUrl(d.imageUrl, 120)} alt="" />
                          <Typography component={RouterLink} to={`/dinosaurs/${d.slug}`} sx={{ fontWeight: 600, color: 'inherit', textDecoration: 'none', '&:hover': { color: palette.gold } }}>
                            {d.name}
                          </Typography>
                          <IconButton size="small" aria-label={`Remove ${d.name}`} onClick={() => remove(d.slug)} sx={{ ml: 'auto' }}>
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.label}>
                      <TableCell component="th" scope="row" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                        {r.label}
                      </TableCell>
                      {dinos.map((d) => (
                        <TableCell key={d.slug} sx={{ verticalAlign: 'top' }}>
                          {r.render(d)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Container>
    </>
  );
};

export default ComparePage;
