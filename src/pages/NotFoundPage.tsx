import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Button, Container, Stack, Typography } from '@mui/material';
import { usePageMeta } from '../seo/usePageMeta';
import { notFoundMeta } from '../seo/meta';

const NotFoundPage: React.FC<{ message?: string }> = ({ message = "This page doesn't exist — perhaps it went extinct." }) => {
  usePageMeta(notFoundMeta());
  return (
  <Container maxWidth="md" sx={{ pt: { xs: 16, md: 22 }, pb: 10, textAlign: 'center' }}>
    <Typography variant="overline" color="primary">
      Not found
    </Typography>
    <Typography variant="h2" sx={{ mb: 2 }}>
      Lost in deep time
    </Typography>
    <Typography color="text.secondary" sx={{ mb: 4 }}>
      {message}
    </Typography>
    <Stack direction="row" spacing={2} justifyContent="center">
      <Button component={RouterLink} to="/" variant="outlined" color="inherit">
        Home
      </Button>
      <Button component={RouterLink} to="/encyclopedia" variant="contained">
        Encyclopedia
      </Button>
    </Stack>
  </Container>
  );
};

export default NotFoundPage;
