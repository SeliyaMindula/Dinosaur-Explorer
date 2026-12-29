import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AppBar, Badge, Box, Button, Container, Drawer, IconButton, List, ListItemButton, ListItemText, Toolbar, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { palette, fonts } from '../../theme';
import { useCompare } from '../../compare/CompareContext';
import { publicAsset } from '../../lib/assets';

export const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/encyclopedia', label: 'Dinosaur Encyclopedia' },
  { to: '/world', label: 'Prehistoric World' },
  { to: '/compare', label: 'Compare' },
  { to: '/about', label: 'About' },
];

const SiteHeader: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { selected } = useCompare();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        backgroundColor: scrolled ? alpha(palette.midnight, 0.86) : 'transparent',
        backdropFilter: scrolled ? 'blur(14px)' : 'none',
        borderBottom: `1px solid ${scrolled ? alpha(palette.bone, 0.08) : 'transparent'}`,
        transition: 'background-color 0.3s ease, border-color 0.3s ease',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ minHeight: { xs: 60, md: 72 }, gap: 2 }}>
          <Box component={NavLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, textDecoration: 'none', color: 'inherit', mr: 'auto' }}>
            <Box component="img" src={publicAsset('favicon.svg')} alt="" width={30} height={30} sx={{ display: 'block', borderRadius: '7px', width: { xs: 26, md: 30 }, height: { xs: 26, md: 30 } }} />
            <Typography component="span" sx={{ fontFamily: fonts.display, fontSize: { xs: '1.4rem', md: '1.6rem' }, fontWeight: 600, color: palette.bone, letterSpacing: '0.01em' }}>
              Dinosaur Explorer
            </Typography>
          </Box>

          <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5 }}>
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.to}
                component={NavLink}
                to={item.to}
                end={item.end}
                sx={{
                  color: alpha(palette.bone, 0.72),
                  fontWeight: 500,
                  fontSize: '0.88rem',
                  px: 1.5,
                  position: 'relative',
                  '&.active': { color: palette.bone },
                  '&.active::after': { content: '""', position: 'absolute', left: 12, right: 12, bottom: 4, height: '1px', backgroundColor: palette.gold },
                  '&:hover': { color: palette.bone, backgroundColor: 'transparent' },
                }}
              >
                {item.to === '/compare' && selected.length > 0 ? (
                  <Badge badgeContent={selected.length} color="primary" sx={{ '& .MuiBadge-badge': { right: -10, top: 2 } }}>
                    {item.label}
                  </Badge>
                ) : (
                  item.label
                )}
              </Button>
            ))}
          </Box>

          <IconButton aria-label="Open navigation" onClick={() => setOpen(true)} sx={{ display: { md: 'none' }, color: palette.bone }}>
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)} PaperProps={{ sx: { width: 280, backgroundColor: palette.midnight } }}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
          <IconButton aria-label="Close navigation" onClick={() => setOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Box>
        <List component="nav" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <ListItemButton key={item.to} component={NavLink} to={item.to} end={item.end} sx={{ '&.active': { color: palette.gold } }}>
              <ListItemText primary={item.to === '/compare' && selected.length ? `${item.label} (${selected.length})` : item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
};

export default SiteHeader;
