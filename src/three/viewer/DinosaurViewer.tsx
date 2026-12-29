import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import DinosaurCanvas from './DinosaurCanvas';
import ModelLoader from './ModelLoader';
import CameraController from './CameraController';
import ViewerToolbar from './ViewerToolbar';
import LoadingIndicator from './LoadingIndicator';
import ErrorFallback, { ThreeErrorBoundary } from './ErrorFallback';
import type { ModelBounds } from './DinosaurModel';
import { ClipInfo, findClip } from '../shared/modelUtils';
import type { DinosaurModelConfig } from '../../lib/dinosaurs';
import { isWebGLAvailable } from '../../lib/device';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { palette } from '../../theme';

export interface DinosaurViewerProps {
  name: string;
  model: DinosaurModelConfig;
  height?: number | string | Record<string, number | string>;
  /** Clip to start with if present (falls back to Idle, then the first clip). */
  initialClip?: string;
  /** Render paused (e.g. while hidden behind another layer). */
  paused?: boolean;
}

/**
 * Reusable interactive 3D viewer for a single dinosaur GLB.
 *
 * DinosaurViewer
 *  ├─ DinosaurCanvas        (renderer, lights, stage)
 *  │   ├─ ModelLoader       (Suspense) → DinosaurModel (+ useClipPlayer = AnimationController)
 *  │   └─ CameraController  (orbit / zoom / reset / framing)
 *  ├─ ViewerToolbar         (animation + camera + fullscreen)
 *  ├─ LoadingIndicator      (real loader progress)
 *  └─ ErrorFallback         (WebGL missing, model failed)
 */
const DinosaurViewer: React.FC<DinosaurViewerProps> = ({ name, model, height = 460, initialClip, paused = false }) => {
  const container = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [clips, setClips] = useState<ClipInfo[]>([]);
  const [bounds, setBounds] = useState<ModelBounds | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const [resetToken, setResetToken] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  const path = showSkeleton && model.skeletonModelPath ? model.skeletonModelPath : model.modelPath;

  // Reset viewer state when the model changes.
  useEffect(() => {
    setClips([]);
    setBounds(null);
    setClip(null);
  }, [path]);

  const onLoaded = useCallback(
    (loaded: ClipInfo[], b: ModelBounds) => {
      setClips(loaded);
      setBounds(b);
      const start = findClip(loaded, [initialClip ?? 'Idle', 'Idle', 'Walk']) ?? loaded[0];
      setClip(start ? start.label : null);
    },
    [initialClip]
  );

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = container.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => undefined);
  }, []);

  const loading = !bounds;

  return (
    <Box
      ref={container}
      sx={{
        position: 'relative',
        width: '100%',
        height: fullscreen ? '100vh' : height,
        borderRadius: fullscreen ? 0 : 1,
        overflow: 'hidden',
        backgroundColor: palette.night,
        border: fullscreen ? 'none' : `1px solid ${alpha(palette.bone, 0.08)}`,
      }}
      aria-label={`Interactive 3D model of ${name}`}
      role="region"
    >
      {!webgl ? (
        <ErrorFallback message="Your browser or device does not support WebGL, so the 3D model cannot be displayed. All scientific information remains available on this page." />
      ) : (
        <ThreeErrorBoundary
          resetKey={`${path}:${attempt}`}
          fallback={(_, reset) => (
            <ErrorFallback
              title="Model failed to load"
              message={`The 3D model for ${name} could not be loaded. Check your connection and try again.`}
              onRetry={() => {
                setAttempt((a) => a + 1);
                reset();
              }}
            />
          )}
        >
          <DinosaurCanvas frameloop={paused ? 'never' : 'always'}>
            <ModelLoader key={`${path}:${attempt}`} path={path} yawOffset={model.yawOffset} clip={clip} playing={playing} speed={speed} onLoaded={onLoaded} />
            <CameraController bounds={bounds} autoRotate={autoRotate} resetToken={resetToken} />
          </DinosaurCanvas>
          <LoadingIndicator visible={loading} label={`Loading ${name}`} />
          {!loading && (
            <>
              <Typography
                variant="caption"
                sx={{ position: 'absolute', top: 12, left: 14, color: alpha(palette.bone, 0.55), pointerEvents: 'none', display: { xs: 'none', sm: 'block' } }}
              >
                Drag to rotate · Scroll or pinch to zoom
              </Typography>
              <ViewerToolbar
                clips={clips.map((c) => c.label)}
                clip={clip}
                onClip={setClip}
                playing={playing}
                onTogglePlay={() => setPlaying((p) => !p)}
                speed={speed}
                onSpeed={setSpeed}
                autoRotate={autoRotate}
                onToggleAutoRotate={() => setAutoRotate((a) => !a)}
                onReset={() => {
                  setResetToken((t) => t + 1);
                  setAutoRotate(false);
                }}
                fullscreen={fullscreen}
                onToggleFullscreen={toggleFullscreen}
                skeleton={{ available: !!(model.hasSkeleton && model.skeletonModelPath), active: showSkeleton, onToggle: () => setShowSkeleton((s) => !s) }}
              />
            </>
          )}
        </ThreeErrorBoundary>
      )}
    </Box>
  );
};

export default DinosaurViewer;
