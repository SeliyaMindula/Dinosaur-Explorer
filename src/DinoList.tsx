import React, { useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Dino from './Dino';
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Paper,
  InputAdornment,
  Chip,
  Stack,
  FormControlLabel,
  Switch,
  Button,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import { getAllDinosaurs, periodRank, SORT_OPTIONS, SortKey, sortDinosaurs } from './lib/dinosaurs';
import { palette } from './theme';

const ERAS = ['Triassic', 'Jurassic', 'Cretaceous'];

/**
 * Encyclopedia list: search, filter and sort over the full dataset.
 * Filter state lives in the URL so views can be linked and survive refresh.
 */
const DinoList = () => {
  const [params, setParams] = useSearchParams();
  const searchTerm = params.get('q') ?? '';
  const dietFilter = params.get('diet') ?? 'all';
  const periodFilter = params.get('period') ?? 'all';
  const eraFilter = params.get('era') ?? 'all';
  const sortKey = (params.get('sort') as SortKey) || 'name-asc';
  const modelsOnly = params.get('models') === '1';

  const update = useCallback(
    (key: string, value: string | null) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === null || value === '' || value === 'all') next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const dinos = useMemo(() => getAllDinosaurs(), []);
  const uniquePeriods = useMemo(
    () => Array.from(new Set(dinos.map((d) => d.period))).sort((a, b) => periodRank(a) - periodRank(b)),
    [dinos]
  );
  const uniqueDiets = useMemo(() => Array.from(new Set(dinos.map((d) => d.diet))), [dinos]);

  const filteredDinos = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const list = dinos.filter((dino) => {
      const matchesSearch = dino.name.toLowerCase().includes(term) || dino.description.toLowerCase().includes(term);
      const matchesDiet = dietFilter === 'all' || dino.diet === dietFilter;
      const matchesPeriod = periodFilter === 'all' || dino.period === periodFilter;
      const matchesEra = eraFilter === 'all' || dino.period.includes(eraFilter);
      const matchesModel = !modelsOnly || !!dino.model;
      return matchesSearch && matchesDiet && matchesPeriod && matchesEra && matchesModel;
    });
    return sortDinosaurs(list, SORT_OPTIONS.some((o) => o.value === sortKey) ? sortKey : 'name-asc');
  }, [dinos, searchTerm, dietFilter, periodFilter, eraFilter, modelsOnly, sortKey]);

  const hasFilters = !!searchTerm || dietFilter !== 'all' || periodFilter !== 'all' || eraFilter !== 'all' || modelsOnly;

  return (
    <Box sx={{ py: 2 }}>
      {/* Search, filter and sort */}
      <Paper
        component="section"
        aria-label="Search and filter"
        sx={{ p: { xs: 2, md: 3 }, mb: 4, backgroundColor: alpha(palette.night, 0.8), border: `1px solid ${alpha(palette.bone, 0.08)}` }}
      >
        <Typography variant="h6" component="h2" sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterListIcon fontSize="small" sx={{ color: palette.gold }} />
          Search & Filter
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '2fr 1fr 1fr 1fr 1.3fr' }, gap: 2 }}>
          <TextField
            fullWidth
            label="Search dinosaurs..."
            value={searchTerm}
            onChange={(e) => update('q', e.target.value)}
            sx={{ gridColumn: { sm: '1 / -1', lg: 'auto' } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />

          <FormControl fullWidth>
            <InputLabel id="diet-label">Diet</InputLabel>
            <Select labelId="diet-label" value={dietFilter} label="Diet" onChange={(e) => update('diet', e.target.value)}>
              <MenuItem value="all">All Diets</MenuItem>
              {uniqueDiets.map((diet) => (
                <MenuItem key={diet} value={diet}>
                  {diet}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="period-label">Period</InputLabel>
            <Select labelId="period-label" value={periodFilter} label="Period" onChange={(e) => update('period', e.target.value)}>
              <MenuItem value="all">All Periods</MenuItem>
              {uniquePeriods.map((period) => (
                <MenuItem key={period} value={period}>
                  {period}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="era-label">Era</InputLabel>
            <Select labelId="era-label" value={eraFilter} label="Era" onChange={(e) => update('era', e.target.value)}>
              <MenuItem value="all">All Eras</MenuItem>
              {ERAS.map((era) => (
                <MenuItem key={era} value={era}>
                  {era}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="sort-label">Sort by</InputLabel>
            <Select labelId="sort-label" value={sortKey} label="Sort by" onChange={(e) => update('sort', e.target.value === 'name-asc' ? null : e.target.value)}>
              {SORT_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mt: 2 }} spacing={1}>
          <FormControlLabel
            control={<Switch checked={modelsOnly} onChange={(e) => update('models', e.target.checked ? '1' : null)} />}
            label={<Typography variant="body2">Only show dinosaurs with a 3D model</Typography>}
          />
          {hasFilters && (
            <Button size="small" color="inherit" onClick={() => setParams({}, { replace: true })} sx={{ color: 'text.secondary', alignSelf: 'flex-start' }}>
              Reset all filters
            </Button>
          )}
        </Stack>

        {/* Active Filters Display */}
        {hasFilters && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Active filters:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {searchTerm && <Chip label={`Search: "${searchTerm}"`} onDelete={() => update('q', null)} color="primary" variant="outlined" size="small" />}
              {dietFilter !== 'all' && <Chip label={`Diet: ${dietFilter}`} onDelete={() => update('diet', null)} color="secondary" variant="outlined" size="small" />}
              {periodFilter !== 'all' && <Chip label={`Period: ${periodFilter}`} onDelete={() => update('period', null)} variant="outlined" size="small" />}
              {eraFilter !== 'all' && <Chip label={`Era: ${eraFilter}`} onDelete={() => update('era', null)} variant="outlined" size="small" />}
              {modelsOnly && <Chip label="3D models only" onDelete={() => update('models', null)} variant="outlined" size="small" />}
            </Stack>
          </Box>
        )}
      </Paper>

      {/* Results Count */}
      <Box sx={{ mb: 3 }} aria-live="polite">
        <Typography variant="body1" color="text.secondary">
          {filteredDinos.length} dinosaur{filteredDinos.length !== 1 ? 's' : ''} found
        </Typography>
      </Box>

      {/* Dinosaur Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 3 }}>
        {filteredDinos.map((dino) => (
          <Dino key={dino.slug} dinoInfo={dino} />
        ))}
      </Box>

      {/* No Results Message */}
      {filteredDinos.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h4" sx={{ mb: 1 }}>
            No dinosaurs found
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Try adjusting your search terms or filters
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default DinoList;
