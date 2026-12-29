import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ModelBounds } from './DinosaurModel';

interface CameraControllerProps {
  bounds: ModelBounds | null;
  autoRotate: boolean;
  /** Changing this value re-frames the camera. */
  resetToken: number;
}

/**
 * Orbit camera for model inspection: frames the model from a 3/4 view,
 * clamps zoom to sensible limits and resets on demand.
 */
const CameraController: React.FC<CameraControllerProps> = ({ bounds, autoRotate, resetToken }) => {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  useEffect(() => {
    if (!bounds || !controls.current) return;
    const radius = Math.max(bounds.width, bounds.height, bounds.depth) * 0.5;
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const aspect = size.width / Math.max(size.height, 1);
    const fitFov = aspect < 1 ? 2 * Math.atan(Math.tan(fov / 2) * aspect) : fov;
    const distance = (radius / Math.sin(fitFov / 2)) * 1.05;
    const target = new THREE.Vector3(0, bounds.height * 0.45, 0);
    const dir = new THREE.Vector3(0.75, 0.32, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    camera.near = distance / 100;
    camera.far = distance * 20;
    camera.updateProjectionMatrix();
    controls.current.target.copy(target);
    controls.current.minDistance = radius * 0.6;
    controls.current.maxDistance = distance * 2.5;
    controls.current.update();
    controls.current.saveState();
    // `size` is intentionally excluded: resizing should not re-frame mid-inspection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds, resetToken, camera]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      autoRotate={autoRotate}
      autoRotateSpeed={0.8}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
};

export default CameraController;
