import React, { useEffect } from 'react';
import { useDinosaurModel } from '../shared/useDinosaurModel';
import { useClipPlayer } from '../shared/useClipPlayer';
import { ClipInfo } from '../shared/modelUtils';

export interface ModelBounds {
  width: number;
  height: number;
  depth: number;
}

interface DinosaurModelProps {
  path: string;
  yawOffset?: number;
  clip: string | null;
  playing: boolean;
  speed: number;
  onLoaded: (clips: ClipInfo[], bounds: ModelBounds) => void;
}

/** Normalised model size (largest dimension) inside the viewer, in world units. */
export const VIEWER_MODEL_SIZE = 4;

/** Renders one GLB, normalised and grounded at y=0, and plays its clips. */
const DinosaurModel: React.FC<DinosaurModelProps> = ({ path, yawOffset = 0, clip, playing, speed, onLoaded }) => {
  const model = useDinosaurModel(path, { fitSize: VIEWER_MODEL_SIZE });
  useClipPlayer(model.scene, model.clips, { clip, playing, speed });

  useEffect(() => {
    const s = model.normalization.size;
    onLoaded(model.clips, { width: s.x, height: s.y, depth: s.z });
  }, [model, onLoaded]);

  const { scale, offset } = model.normalization;
  return (
    <group rotation={[0, yawOffset, 0]}>
      <group position={offset} scale={scale}>
        <primitive object={model.scene} />
      </group>
    </group>
  );
};

export default DinosaurModel;
