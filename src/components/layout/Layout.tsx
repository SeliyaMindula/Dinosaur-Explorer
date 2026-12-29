import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import ReactGA from 'react-ga4';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import CompareTray from '../CompareTray';

/** Scroll to top and report a GA page view on every route change. */
const RouteEffects: React.FC = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo?.(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (ReactGA.isInitialized) ReactGA.send({ hitType: 'pageview', page: pathname + search });
  }, [pathname, search]);
  return null;
};

const Layout: React.FC = () => (
  <Box className="App" sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
    <RouteEffects />
    <a className="skip-link" href="#main-content">
      Skip to content
    </a>
    <SiteHeader />
    <Box component="main" id="main-content" tabIndex={-1} sx={{ flex: 1, outline: 'none' }}>
      <Outlet />
    </Box>
    <SiteFooter />
    <CompareTray />
  </Box>
);

/** Full-screen layout for the 3D world: no header/footer chrome. */
export const ImmersiveLayout: React.FC = () => (
  <Box sx={{ position: 'fixed', inset: 0, backgroundColor: '#000' }}>
    <RouteEffects />
    <Outlet />
  </Box>
);

export default Layout;
