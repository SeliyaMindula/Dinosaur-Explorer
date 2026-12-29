import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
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
 * Routing uses HashRouter so every route works on GitHub Pages (static
 * hosting, sub-path deployment, no server rewrites). The site root still
 * loads exactly as before; all pages are reachable as #/route.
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
        <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppRoutes />
        </HashRouter>
      </CompareProvider>
    </ThemeProvider>
  );
}

export default App;
