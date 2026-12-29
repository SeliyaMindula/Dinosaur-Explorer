import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { heightAt, riverDistance, TERRAIN_SIZE, WATER_LEVEL, MOUNTAIN_START, RIVER_HALF_WIDTH } from '../worldConfig';
import { TERRAIN_TEXTURES, WATER_NORMALS } from '../worldAssets';

// ---------------------------------------------------------------------------
// Noise helpers (deterministic, CPU-side, used for splat weights)
// ---------------------------------------------------------------------------
function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function valueNoise(x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, z: number): number {
  return valueNoise(x, z) * 0.55 + valueNoise(x * 2.1 + 17, z * 2.1 - 9) * 0.3 + valueNoise(x * 4.3 - 5, z * 4.3 + 3) * 0.15;
}
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Metres per texture repeat for [moss, lush, mud, rock]. */
const TILE = new THREE.Vector4(5.5, 7, 4.5, 9);

const vertexPars = /* glsl */ `
  attribute vec4 splat;
  varying vec4 vSplat;
  varying vec2 vTerrainXZ;
`;
const vertexMain = /* glsl */ `
  #include <begin_vertex>
  vSplat = splat;
  vec4 terrainWorld = modelMatrix * vec4(position, 1.0);
  // Flip z so world-space UVs follow the same orientation as the plane's UVs (keeps the TBN correct).
  vTerrainXZ = vec2(terrainWorld.x, -terrainWorld.z);
`;
const fragmentPars = /* glsl */ `
  uniform sampler2D tMoss; uniform sampler2D tLush; uniform sampler2D tMud; uniform sampler2D tRock;
  uniform sampler2D nMoss; uniform sampler2D nLush; uniform sampler2D nMud; uniform sampler2D nRock;
  uniform vec4 uTile;
  varying vec4 vSplat;
  varying vec2 vTerrainXZ;
  vec4 terrainWeights() {
    vec4 w = max(vSplat, vec4(0.0));
    return w / max(dot(w, vec4(1.0)), 1e-4);
  }
`;
const mapFragment = /* glsl */ `
  vec4 sw = terrainWeights();
  vec2 uvM = vTerrainXZ / uTile.x;
  // Two-scale sampling of the base layer breaks up visible tiling.
  vec3 cMoss = mix(texture2D(tMoss, uvM).rgb, texture2D(tMoss, uvM * 0.23 + vec2(0.37, 0.71)).rgb, 0.4);
  // The litter photoscan is autumnal; shift it toward a damp, olive Mesozoic floor.
  cMoss = mix(cMoss, vec3(dot(cMoss, vec3(0.3, 0.59, 0.11))), 0.35) * vec3(0.74, 0.86, 0.58);
  vec3 cLush = texture2D(tLush, vTerrainXZ / uTile.y).rgb * vec3(0.92, 1.0, 0.85);
  vec3 cMud = texture2D(tMud, vTerrainXZ / uTile.z).rgb * 0.78;
  vec3 cRock = mix(texture2D(tRock, vTerrainXZ / uTile.w).rgb, texture2D(tRock, vTerrainXZ / (uTile.w * 4.1)).rgb, 0.45);
  diffuseColor.rgb *= cMoss * sw.x + cLush * sw.y + cMud * sw.z + cRock * sw.w;
`;
const normalFragment = /* glsl */ `
  vec3 nM = texture2D(nMoss, vTerrainXZ / uTile.x).xyz * 2.0 - 1.0;
  vec3 nL = texture2D(nLush, vTerrainXZ / uTile.y).xyz * 2.0 - 1.0;
  vec3 nD = texture2D(nMud, vTerrainXZ / uTile.z).xyz * 2.0 - 1.0;
  vec3 nR = texture2D(nRock, vTerrainXZ / uTile.w).xyz * 2.0 - 1.0;
  vec3 mapN = normalize(nM * sw.x + nL * sw.y + nD * sw.z + nR * sw.w);
  mapN.xy *= normalScale;
  normal = normalize(tbn * mapN);
`;
const roughnessFragment = /* glsl */ `
  // Wet mud is shinier than the forest floor.
  float roughnessFactor = roughness * (1.0 - 0.5 * sw.z);
`;

function configure(tex: THREE.Texture, srgb: boolean, anisotropy: number) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
}

/**
 * Heightfield terrain with a 4-layer photoscanned splat material
 * (mossy floor, lush patches, wet riverbank mud, mossy rock on slopes).
 */
export const Terrain: React.FC<{ segments: number; receiveShadow: boolean }> = ({ segments, receiveShadow }) => {
  const gl = useThree((s) => s.gl);
  const tex = useTexture({
    tMoss: TERRAIN_TEXTURES.moss.diff,
    tLush: TERRAIN_TEXTURES.lush.diff,
    tMud: TERRAIN_TEXTURES.mud.diff,
    tRock: TERRAIN_TEXTURES.rock.diff,
    nMoss: TERRAIN_TEXTURES.moss.nor,
    nLush: TERRAIN_TEXTURES.lush.nor,
    nMud: TERRAIN_TEXTURES.mud.nor,
    nRock: TERRAIN_TEXTURES.rock.nor,
  });

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segments, segments);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const splat = new Float32Array(pos.count * 4);
    const tint = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const slope = 1 - nrm.getY(i);
      const r = Math.hypot(x, z);
      const rock = Math.max(smoothstep(0.12, 0.32, slope), smoothstep(MOUNTAIN_START - 4, MOUNTAIN_START + 22, r));
      const d = riverDistance(x, z);
      const mud = (1 - smoothstep(RIVER_HALF_WIDTH * 0.7, RIVER_HALF_WIDTH + 5, d)) * (1 - rock);
      const wetBank = 1 - smoothstep(RIVER_HALF_WIDTH + 3, RIVER_HALF_WIDTH + 16, d);
      const lush = smoothstep(0.38, 0.62, fbm(x * 0.045, z * 0.045) + wetBank * 0.3) * (1 - rock) * (1 - mud);
      const moss = Math.max(0, 1 - rock - mud - lush);
      splat.set([moss, lush, mud, rock], i * 4);
      // Macro brightness variation so large areas never look uniform.
      const v = 0.72 + fbm(x * 0.012 + 40, z * 0.012 - 20) * 0.3;
      tint.set([v, v, v * 0.97], i * 3);
    }
    g.setAttribute('splat', new THREE.BufferAttribute(splat, 4));
    g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    return g;
  }, [segments]);

  const material = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    [tex.tMoss, tex.tLush, tex.tMud, tex.tRock].forEach((t) => configure(t, true, aniso));
    [tex.nMoss, tex.nLush, tex.nMud, tex.nRock].forEach((t) => configure(t, false, aniso));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, normalMap: tex.nMoss, normalScale: new THREE.Vector2(1.1, 1.1) });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        tMoss: { value: tex.tMoss },
        tLush: { value: tex.tLush },
        tMud: { value: tex.tMud },
        tRock: { value: tex.tRock },
        nMoss: { value: tex.nMoss },
        nLush: { value: tex.nLush },
        nMud: { value: tex.nMud },
        nRock: { value: tex.nRock },
        uTile: { value: TILE },
      });
      shader.vertexShader = vertexPars + shader.vertexShader.replace('#include <begin_vertex>', vertexMain);
      shader.fragmentShader =
        fragmentPars +
        shader.fragmentShader
          .replace('#include <map_fragment>', mapFragment)
          .replace('#include <normal_fragment_maps>', normalFragment)
          .replace('#include <roughnessmap_fragment>', roughnessFragment);
    };
    m.customProgramCacheKey = () => 'terrain-splat-v2';
    return m;
  }, [tex.tMoss, tex.tLush, tex.tMud, tex.tRock, tex.nMoss, tex.nLush, tex.nMud, tex.nRock, gl]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  return <mesh geometry={geometry} material={material} receiveShadow={receiveShadow} />;
};

/**
 * River surface: reflective PBR water lit by the sky HDRI, with a scrolling
 * normal map for ripples. The terrain hides the plane outside the channel.
 */
export const Water: React.FC = () => {
  const normals = useTexture(WATER_NORMALS);
  const material = useMemo(() => {
    normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
    normals.repeat.set(36, 36);
    return new THREE.MeshStandardMaterial({
      color: '#22332d',
      roughness: 0.04,
      metalness: 0,
      normalMap: normals,
      normalScale: new THREE.Vector2(0.35, 0.35),
      envMapIntensity: 1.3,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
  }, [normals]);
  useFrame((_, dt) => {
    normals.offset.x += dt * 0.004;
    normals.offset.y += dt * 0.0065;
  });
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL, 0]} material={material} receiveShadow>
      <planeGeometry args={[TERRAIN_SIZE * 0.75, TERRAIN_SIZE * 0.75]} />
    </mesh>
  );
};
