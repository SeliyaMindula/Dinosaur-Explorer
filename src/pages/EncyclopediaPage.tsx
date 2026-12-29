import React from 'react';
import { Container } from '@mui/material';
import DinoList from '../DinoList';
import PageHeader from '../components/PageHeader';
import { getDatasetStats } from '../lib/dinosaurs';
import { publicAsset } from '../lib/assets';

const EncyclopediaPage: React.FC = () => {
  const stats = getDatasetStats();
  return (
    <>
      <PageHeader
        overline="Dinosaur Encyclopedia"
        title="The Prehistoric Record"
        subtitle={`Search, filter and compare ${stats.total} prehistoric creatures from the Late Triassic to the Late Cretaceous. ${stats.withModels} can be inspected as interactive 3D models.`}
        image={publicAsset('images/Brachiosaurus.jpg')}
      />
      <Container maxWidth="xl" sx={{ pb: 8 }}>
        <DinoList />
      </Container>
    </>
  );
};

export default EncyclopediaPage;
