import React, { useState } from 'react';
import { Box, BoxProps, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { palette } from '../theme';
import { responsiveImage } from '../lib/images';

interface DinoImageProps extends Omit<BoxProps<'img'>, 'src' | 'alt'> {
  src: string;
  name: string;
  /** CSS height of the frame. */
  height?: BoxProps['height'];
  eager?: boolean;
  /** Rendered width hint for choosing the image size (the img sizes attribute). */
  sizes?: string;
}

/**
 * Dataset image with a graceful, non-fake fallback when the file fails to load.
 * (Replaces the previous imperative DOM-manipulation fallback.)
 */
const DinoImage: React.FC<DinoImageProps> = ({ src, name, height = 220, eager, sizes = '(max-width: 600px) 100vw, (max-width: 1200px) 50vw, 420px', sx, ...rest }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <Box
        role="img"
        aria-label={`Image of ${name} unavailable`}
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: `linear-gradient(160deg, ${palette.forest}, ${palette.midnight})`,
          color: alpha(palette.bone, 0.45),
          ...((sx as object) ?? {}),
        }}
      >
        <Typography variant="caption">Image unavailable</Typography>
      </Box>
    );
  }
  return (
    <Box
      component="img"
      {...responsiveImage(src)}
      sizes={sizes}
      alt={name}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      onError={() => setFailed(true)}
      sx={{ width: '100%', height, objectFit: 'cover', display: 'block', ...((sx as object) ?? {}) }}
      {...rest}
    />
  );
};

export default DinoImage;
