import React from 'react';
import { Link, Typography } from '@mui/material';
import { imageCredit } from '../lib/images';

/** "Image: … by …, licence, changes" caption for licensed images. Renders nothing for others. */
const ImageCredit: React.FC<{ src: string }> = ({ src }) => {
  const c = imageCredit(src);
  if (!c) return null;
  return (
    <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, mb: 0 }}>
      Image: “{c.description ?? c.title}” by {c.author},{' '}
      <Link href={c.licenseUrl} target="_blank" rel="noopener noreferrer license" color="inherit">
        {c.license}
      </Link>
      , via{' '}
      <Link href={c.source} target="_blank" rel="noopener noreferrer" color="inherit">
        Wikimedia Commons
      </Link>
      {c.changes ? `. ${c.changes}.` : '.'}
    </Typography>
  );
};

export default ImageCredit;
