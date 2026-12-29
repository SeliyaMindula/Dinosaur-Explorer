import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import App, { AppRoutes } from './App';
import theme from './theme';
import { CompareProvider } from './compare/CompareContext';
import dinosaurData from './data/dinosaurs.json';

function renderAt(path: string) {
  return render(
    <ThemeProvider theme={theme}>
      <CompareProvider>
        <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppRoutes />
        </MemoryRouter>
      </CompareProvider>
    </ThemeProvider>
  );
}

beforeEach(() => window.localStorage.clear());

test('renders dinosaur explorer title', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: /Dinosaur Explorer/i })).toBeInTheDocument();
});

test('renders subtitle about prehistoric creatures', () => {
  render(<App />);
  expect(screen.getAllByText(/Discover the fascinating world of prehistoric creatures/i).length).toBeGreaterThan(0);
});

test('home page offers both experiences', () => {
  renderAt('/');
  expect(screen.getByRole('link', { name: /Explore Prehistoric World/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Discover Dinosaurs/i })).toBeInTheDocument();
});

test('main navigation lists every section', () => {
  renderAt('/');
  const nav = screen.getAllByRole('navigation', { name: 'Main' })[0];
  ['Home', 'Dinosaur Encyclopedia', 'Prehistoric World', 'Compare', 'About'].forEach((label) => {
    expect(within(nav).getByRole('link', { name: new RegExp(label) })).toBeInTheDocument();
  });
});

test('encyclopedia shows every dinosaur in the dataset', () => {
  renderAt('/encyclopedia');
  expect(screen.getByText(`${dinosaurData.dinosaurs.length} dinosaurs found`)).toBeInTheDocument();
  dinosaurData.dinosaurs.forEach((d) => {
    expect(screen.getByRole('heading', { name: d.name })).toBeInTheDocument();
  });
});

test('encyclopedia search filters by name and description', () => {
  renderAt('/encyclopedia');
  fireEvent.change(screen.getByLabelText(/Search dinosaurs/i), { target: { value: 'Velociraptor' } });
  expect(screen.getByRole('heading', { name: 'Velociraptor' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Triceratops' })).not.toBeInTheDocument();
});

test('encyclopedia filters come from the URL', () => {
  renderAt('/encyclopedia?diet=Omnivore');
  const omnivores = dinosaurData.dinosaurs.filter((d) => d.diet === 'Omnivore');
  expect(screen.getByText(`${omnivores.length} dinosaur${omnivores.length === 1 ? '' : 's'} found`)).toBeInTheDocument();
  expect(screen.getByText('Diet: Omnivore')).toBeInTheDocument();
});

test('empty state appears when nothing matches', () => {
  renderAt('/encyclopedia?q=zzzz-no-match');
  expect(screen.getByText('No dinosaurs found')).toBeInTheDocument();
});

test('See More opens the quick-view dialog with discovery and fun facts', () => {
  renderAt('/encyclopedia?q=Triceratops');
  fireEvent.click(screen.getAllByRole('button', { name: 'See More' })[0]);
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Discovery')).toBeInTheDocument();
  expect(within(dialog).getByText(dinosaurData.dinosaurs.find((d) => d.name === 'Triceratops')!.discovery)).toBeInTheDocument();
});

test('profile page for a dinosaur without a 3D model shows the unavailable state', () => {
  renderAt('/dinosaurs/spinosaurus');
  expect(screen.getByRole('heading', { level: 1, name: 'Spinosaurus' })).toBeInTheDocument();
  expect(screen.getByText(/3D model not yet available/i)).toBeInTheDocument();
});

test('unknown dinosaur shows not-found page', () => {
  renderAt('/dinosaurs/not-a-dinosaur');
  expect(screen.getByText(/couldn't find that dinosaur/i)).toBeInTheDocument();
});

test('compare page shows dataset values for selected dinosaurs', () => {
  renderAt('/compare?d=triceratops,stegosaurus');
  const table = screen.getByRole('table', { name: /Dinosaur comparison/i });
  expect(within(table).getByText('Triceratops')).toBeInTheDocument();
  expect(within(table).getByText(/26,000 pounds/)).toBeInTheDocument();
});
