import React, { Suspense } from 'react';
import DinosaurModel, { ModelBounds } from './DinosaurModel';
import { ClipInfo } from '../shared/modelUtils';

interface ModelLoaderProps {
  path: string;
  yawOffset?: number;
  clip: string | null;
  playing: boolean;
  speed: number;
  onLoaded: (clips: ClipInfo[], bounds: ModelBounds) => void;
}

/**
 * Suspense boundary for GLB loading inside the canvas. Errors propagate to the
 * DOM-level ThreeErrorBoundary in DinosaurViewer, so a failed load never
 * crashes the page.
 */
const ModelLoader: React.FC<ModelLoaderProps> = (props) => (
  <Suspense fallback={null}>
    <DinosaurModel {...props} />
  </Suspense>
);

export default ModelLoader;
