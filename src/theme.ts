import { createTheme, alpha } from '@mui/material/styles';

/** Design tokens for the cinematic natural-history identity. */
export const palette = {
  midnight: '#07090A',
  night: '#0D1210',
  forest: '#13261C',
  forestDeep: '#0B1A12',
  moss: '#2D4A36',
  fern: '#5E7F5A',
  gold: '#C9A45C',
  goldSoft: '#E2C88E',
  bone: '#E9E2D0',
  stone: '#A39E91',
  stoneDark: '#5E5A52',
  ember: '#B5523B',
};

export const fonts = {
  display: '"Cormorant Garamond", "Times New Roman", serif',
  body: '"Inter", "Helvetica Neue", Arial, sans-serif',
};

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: palette.gold, light: palette.goldSoft, dark: '#9C7D3F', contrastText: palette.midnight },
    secondary: { main: palette.fern, light: '#7E9E78', dark: palette.moss },
    error: { main: palette.ember },
    success: { main: '#6E9A6A' },
    background: { default: palette.midnight, paper: palette.night },
    text: { primary: palette.bone, secondary: alpha(palette.bone, 0.66) },
    divider: alpha(palette.bone, 0.1),
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: fonts.body,
    h1: { fontFamily: fonts.display, fontWeight: 600, fontSize: '4rem', lineHeight: 1.02, letterSpacing: '-0.01em' },
    h2: { fontFamily: fonts.display, fontWeight: 600, fontSize: '2.75rem', lineHeight: 1.1 },
    h3: { fontFamily: fonts.display, fontWeight: 600, fontSize: '2rem', lineHeight: 1.15 },
    h4: { fontFamily: fonts.display, fontWeight: 600, fontSize: '1.6rem' },
    h5: { fontFamily: fonts.display, fontWeight: 600 },
    h6: { fontWeight: 600, fontSize: '1rem', letterSpacing: '0.01em' },
    overline: { fontWeight: 600, letterSpacing: '0.22em', fontSize: '0.7rem', lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.02em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: palette.midnight },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 4, paddingInline: 18 },
        outlined: { borderColor: alpha(palette.bone, 0.28), '&:hover': { borderColor: palette.gold } },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 4, fontWeight: 500 } } },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: palette.night,
          border: `1px solid ${alpha(palette.bone, 0.08)}`,
          borderRadius: 6,
          transition: 'border-color 0.25s ease, transform 0.25s ease',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: alpha(palette.midnight, 0.92), border: `1px solid ${alpha(palette.bone, 0.12)}`, fontSize: '0.75rem' } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: alpha(palette.bone, 0.03) },
        notchedOutline: { borderColor: alpha(palette.bone, 0.16) },
      },
    },
    MuiDialog: { styleOverrides: { paper: { backgroundColor: palette.night, border: `1px solid ${alpha(palette.bone, 0.1)}` } } },
  },
});

export default theme;
