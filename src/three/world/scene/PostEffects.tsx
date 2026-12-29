import React from 'react';
import { EffectComposer, N8AO, Bloom, ToneMapping, Vignette, SMAA } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

/**
 * Cinematic post-processing for medium/high quality:
 * - N8AO ambient occlusion grounds rocks, trunks and animals in the terrain
 * - gentle bloom on the bright misty sky
 * - ACES filmic tone mapping (done here, because the composer renders in HDR)
 * - soft vignette and SMAA anti-aliasing
 */
const PostEffects: React.FC<{ high: boolean }> = ({ high }) => (
  <EffectComposer multisampling={0}>
    <N8AO aoRadius={high ? 2.2 : 1.8} intensity={high ? 2.6 : 2.2} distanceFalloff={1.2} halfRes depthAwareUpsampling quality={high ? 'medium' : 'performance'} />
    <Bloom intensity={0.18} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    <Vignette offset={0.32} darkness={0.5} />
    <SMAA />
  </EffectComposer>
);

export default PostEffects;
