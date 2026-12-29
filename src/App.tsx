import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';
import Layout, { ImmersiveLayout } from './components/layout/Layout';
import { CompareProvider } from './compare/CompareContext';
import HomePage from './pages/HomePage';
import EncyclopediaPage from './pages/EncyclopediaPage';
import DinosaurProfilePage from './pages/DinosaurProfilePage';
import ComparePage from './pages/ComparePage';
import AboutPage from './pages/AboutPage';
import WorldPage from './pages/WorldPage';
import NotFoundPage from './pages/NotFoundPage';
import './App.css';

/**
 * Routing uses real paths under the GitHub Pages base path, so every page can
 * be indexed and shared. The build writes a static HTML file per route
 * (scripts/postbuild.js) and a 404.html fallback that boots the app for any
 * other path. Legacy #/route URLs are rewritten on load (lib/legacyUrls.ts).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="encyclopedia" element={<EncyclopediaPage />} />
        <Route path="dinosaurs" element={<Navigate to="/encyclopedia" replace />} />
        <Route path="dinosaurs/:slug" element={<DinosaurProfilePage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<ImmersiveLayout />}>
        <Route path="world" element={<WorldPage />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <CompareProvider>
        <BrowserRouter basename={process.env.PUBLIC_URL || undefined} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppRoutes />
        </BrowserRouter>
      </CompareProvider>
    </ThemeProvider>
  );
}

export default App;
