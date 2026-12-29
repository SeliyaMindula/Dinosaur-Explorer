import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

interface ErrorFallbackProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}

/** Shown when WebGL is unavailable or a model cannot be loaded. */
const ErrorFallback: React.FC<ErrorFallbackProps> = ({ title = '3D view unavailable', message, onRetry, children }) => (
  <Box role="alert" sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 3, gap: 1.5 }}>
    <ErrorOutlineIcon sx={{ fontSize: 36, color: 'text.secondary' }} />
    <Typography variant="h6">{title}</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380 }}>
      {message}
    </Typography>
    {onRetry && (
      <Button variant="outlined" color="inherit" onClick={onRetry} sx={{ mt: 1 }}>
        Try again
      </Button>
    )}
    {children}
  </Box>
);

export default ErrorFallback;

interface BoundaryProps {
  fallback: (error: Error, reset: () => void) => React.ReactNode;
  children: React.ReactNode;
  resetKey?: unknown;
}

interface BoundaryState {
  error: Error | null;
}

/** Error boundary for 3D content (GLB 404s, parse errors, context loss). */
export class ThreeErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.warn('[3D] render error:', error.message);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) return this.props.fallback(this.state.error, this.reset);
    return this.props.children;
  }
}
