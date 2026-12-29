import React from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, ContactShadows } from '@react-three/drei';
import { palette } from '../../theme';

/**
 * Stage for single-model inspection: cinematic three-point lighting,
 * soft contact shadow and fog-matched background. Children render the model.
 */
const DinosaurCanvas: React.FC<{ children: React.ReactNode; frameloop?: 'always' | 'demand' | 'never' }> = ({ children, frameloop = 'always' }) => (
  <Canvas
    shadows
    dpr={[1, 2]}
    frameloop={frameloop}
    camera={{ fov: 35, position: [6, 3, 8], near: 0.05, far: 200 }}
    gl={{ antialias: true, powerPreference: 'high-performance' }}
    style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
  >
    <color attach="background" args={[palette.night]} />
    <fog attach="fog" args={[palette.night, 18, 45]} />
    <hemisphereLight args={['#e6e0cc', '#2a3a2c', 1.5]} />
    <directionalLight
      position={[5, 8, 4]}
      intensity={3}
      color="#fff1d6"
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-5}
      shadow-camera-right={5}
      shadow-camera-top={5}
      shadow-camera-bottom={-5}
      shadow-bias={-0.0005}
    />
    {/* Cool rim light from behind for silhouette separation */}
    <directionalLight position={[-6, 4, -6]} intensity={1.6} color="#9fb7c9" />
    {/* Soft front fill so dark-coloured models keep detail */}
    <directionalLight position={[0, 2, 8]} intensity={0.6} color="#fff6e6" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[14, 64]} />
      <meshStandardMaterial color="#1c241e" roughness={1} />
    </mesh>
    <ContactShadows position={[0, 0.01, 0]} opacity={0.55} scale={10} blur={2.4} far={4} />
    <AdaptiveDpr pixelated={false} />
    {children}
  </Canvas>
);

export default DinosaurCanvas;
