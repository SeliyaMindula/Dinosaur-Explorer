import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import { mulberry32, ScatterItem, ScatterKind } from '../worldConfig';
import { PROP_MODELS, VEGETATION_TEXTURES } from '../worldAssets';
import type { WorldRuntime } from '../runtime';
import { correctOrganicMaterial } from '../../shared/modelUtils';

/**
 * Prehistoric forest flora.
 *
 * - Conifers: game-style "branch card" trees. A bark-textured trunk carries
 *   whorls of crossed alpha cards that use a baked fir-branch texture.
 *   Normals point away from the trunk, which gives soft, volumetric canopy
 *   lighting, and a vertex shader adds wind sway. Each tree variant is one
 *   instanced draw call.
 * - Ground cover and props: photoscanned Poly Haven models (fern, shrub,
 *   mossy rocks, boulders, stumps, fallen trunks), instanced. Ferns and
 *   shrubs are only drawn near the player.
 */

// ---------------------------------------------------------------------------
// Shared wind uniform
// ---------------------------------------------------------------------------
const windUniform = { value: 0 };

function addWind(material: THREE.Material, amplitude: number, keepBackfaceNormals: boolean) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWindTime;').replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 windOrigin = instanceMatrix[3].xyz;
      #else
        vec3 windOrigin = vec3(0.0);
      #endif
      float windPhase = windOrigin.x * 0.071 + windOrigin.z * 0.053;
      float windH = max(position.y, 0.0);
      float gust = 0.6 + 0.4 * sin(uWindTime * 0.37 + windPhase * 0.3);
      transformed.x += sin(uWindTime * 1.3 + windPhase) * ${amplitude.toFixed(4)} * windH * windH * gust;
      transformed.z += cos(uWindTime * 1.07 + windPhase * 1.3) * ${(amplitude * 0.8).toFixed(4)} * windH * windH * gust;`
    );
    if (keepBackfaceNormals) {
      // Foliage cards: keep the authored (outward) normal on both faces.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')
      );
    }
  };
  material.customProgramCacheKey = () => `wind-${amplitude}-${keepBackfaceNormals}`;
}

// ---------------------------------------------------------------------------
// Conifer geometry (normalised: height = 1, scaled per instance to metres)
// ---------------------------------------------------------------------------
interface CardBuffers {
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
}

/** One branch card: a quad from the trunk outward with the stem along local +X. */
function pushCard(buf: CardBuffers, origin: THREE.Vector3, dir: THREE.Vector3, side: THREE.Vector3, length: number, width: number, normal: THREE.Vector3, inner = 1, outer = 1) {
  const a = origin.clone().addScaledVector(side, -width / 2);
  const b = origin.clone().addScaledVector(side, width / 2);
  const c = b.clone().addScaledVector(dir, length);
  const d = a.clone().addScaledVector(dir, length);
  const verts = [a, d, c, a, c, b];
  const uvs = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ];
  verts.forEach((v, i) => {
    buf.pos.push(v.x, v.y, v.z);
    buf.nor.push(normal.x, normal.y, normal.z);
    buf.uv.push(uvs[i][0], uvs[i][1]);
    // Baked occlusion: dark near the trunk, lit at the branch tips.
    const c = uvs[i][0] === 0 ? inner : outer;
    buf.col.push(c, c, c);
  });
}

function buildConiferFoliage(seed: number): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const buf: CardBuffers = { pos: [], nor: [], uv: [], col: [] };
  const up = new THREE.Vector3(0, 1, 0);
  const crownStart = 0.26 + rand() * 0.08;
  const whorls = 17;
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1);
    const y = crownStart + t * (0.95 - crownStart);
    const radius = 0.24 * Math.pow(1 - t, 0.85) + 0.035;
    const branches = t > 0.85 ? 4 : 5 + Math.floor(rand() * 2);
    const offset = rand() * Math.PI * 2;
    for (let i = 0; i < branches; i++) {
      const yaw = offset + (i / branches) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const droop = 0.22 + rand() * 0.3 + (1 - t) * 0.15;
      const outward = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const dir = outward.clone().multiplyScalar(Math.cos(droop)).addScaledVector(up, -Math.sin(droop)).normalize();
      const horizontalSide = new THREE.Vector3().crossVectors(up, dir).normalize();
      const verticalSide = new THREE.Vector3().crossVectors(dir, horizontalSide).normalize();
      const length = radius * (0.85 + rand() * 0.3);
      const width = length * 0.55;
      const origin = new THREE.Vector3(0, y + (rand() - 0.5) * 0.015, 0);
      const normal = outward.clone().multiplyScalar(0.8).addScaledVector(up, 0.6).normalize();
      // Lower whorls sit in the shade of the crown above them.
      const inner = 0.28 + 0.32 * t;
      const outer = 0.72 + 0.28 * t;
      pushCard(buf, origin, dir, horizontalSide, length, width, normal, inner, outer);
      pushCard(buf, origin, dir, verticalSide, length, width * 0.75, normal, inner * 0.9, outer * 0.9);
    }
  }
  // Leader at the top: upright crossed cards.
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI;
    const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    pushCard(buf, new THREE.Vector3(0, 0.88, 0), up, side, 0.13, 0.07, new THREE.Vector3(side.z, 0.8, -side.x).normalize());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  g.computeBoundingSphere();
  return g;
}

function buildTrunk(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.0035, 0.016, 1, 9, 6, true);
  g.translate(0, 0.5, 0);
  // Flare the base slightly into roots.
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 0.05) {
      const f = 1 + (0.05 - y) * 9;
      pos.setX(i, pos.getX(i) * f);
      pos.setZ(i, pos.getZ(i) * f);
    }
  }
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 14);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Instancing helpers
// ---------------------------------------------------------------------------
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function writeMatrix(mesh: THREE.InstancedMesh, index: number, it: ScatterItem, sink: number, scaleY = 1) {
  _q.setFromAxisAngle(_up, it.rotation);
  _s.set(it.scale, it.scale * scaleY, it.scale);
  _p.set(it.x, it.y - sink * it.scale, it.z);
  _m.compose(_p, _q, _s);
  mesh.setMatrixAt(index, _m);
}

interface StaticInstancesProps {
  items: ScatterItem[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
  sink?: number;
  scaleY?: (it: ScatterItem) => number;
}

const StaticInstances: React.FC<StaticInstancesProps> = ({ items, geometry, material, castShadow, sink = 0, scaleY }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => writeMatrix(mesh, i, it, sink, scaleY ? scaleY(it) : 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, sink, scaleY, geometry, material]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={castShadow} receiveShadow />;
};

interface NearbyInstancesProps {
  items: ScatterItem[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  runtime: WorldRuntime;
  radius: number;
  max: number;
  castShadow: boolean;
  sink?: number;
}

interface ChunkedInstancesProps extends Omit<StaticInstancesProps, 'scaleY'> {
  /** Chunk edge length in metres. */
  cell: number;
  /** Chunks whose centre is further than this from the camera are skipped (fog hides them). */
  maxDistance: number;
}

/**
 * Static instances split into square chunks. Each chunk has a tight bounding
 * sphere, so three.js frustum-culls it for the camera and for the sun's shadow
 * camera, and chunks beyond the fog are hidden entirely. Drawing one big
 * instanced mesh instead would render every tree on the map twice per frame.
 */
const ChunkedInstances: React.FC<ChunkedInstancesProps> = ({ items, geometry, material, castShadow, sink = 0, cell, maxDistance }) => {
  const chunks = useMemo(() => {
    const map = new Map<string, { x: number; z: number; items: ScatterItem[] }>();
    items.forEach((it) => {
      const cx = Math.floor(it.x / cell);
      const cz = Math.floor(it.z / cell);
      const key = cx + ',' + cz;
      let chunk = map.get(key);
      if (!chunk) {
        chunk = { x: (cx + 0.5) * cell, z: (cz + 0.5) * cell, items: [] };
        map.set(key, chunk);
      }
      chunk.items.push(it);
    });
    return Array.from(map.values());
  }, [items, cell]);
  const group = useRef<THREE.Group>(null);
  const camera = useThree((st) => st.camera);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const reach = maxDistance + cell * 0.71;
    const r2 = reach * reach;
    for (const child of g.children) {
      const { x, z } = child.userData as { x: number; z: number };
      child.visible = (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2 < r2;
    }
  });
  return (
    <group ref={group}>
      {chunks.map((c) => (
        <group key={c.x + ',' + c.z} userData={{ x: c.x, z: c.z }}>
          <StaticInstances items={c.items} geometry={geometry} material={material} castShadow={castShadow} sink={sink} />
        </group>
      ))}
    </group>
  );
};

/** Distance-based rendering: only the items within `radius` of the player are drawn. */
const NearbyInstances: React.FC<NearbyInstancesProps> = ({ items, geometry, material, runtime, radius, max, castShadow, sink = 0 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const last = useRef(new THREE.Vector2(Infinity, Infinity));
  const filled = useRef<THREE.InstancedMesh | null>(null);
  const timer = useRef(0);
  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    timer.current -= dt;
    const p = runtime.player.position;
    const moved = (last.current.x - p.x) ** 2 + (last.current.y - p.z) ** 2 >= 9;
    if (filled.current === mesh && (timer.current > 0 || !moved)) return;
    filled.current = mesh;
    timer.current = 0.35;
    last.current.set(p.x, p.z);
    const r2 = radius * radius;
    let n = 0;
    for (let i = 0; i < items.length && n < max; i++) {
      const it = items[i];
      const dx = it.x - p.x;
      const dz = it.z - p.z;
      if (dx * dx + dz * dz < r2) writeMatrix(mesh, n++, it, sink);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  return <instancedMesh ref={ref} args={[geometry, material, max]} castShadow={castShadow} receiveShadow frustumCulled={false} />;
};

/**
 * Copies a geometry with every attribute as plain Float32. Optimised GLBs use
 * KHR_mesh_quantization (normalised Int16 positions with the scale on the
 * node); baking the node transform into normalised integers would clamp
 * every coordinate to [-1, 1].
 */
function dequantize(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  if (source.index) g.setIndex(Array.from(source.index.array));
  Object.entries(source.attributes).forEach(([name, attr]) => {
    const a = attr as THREE.BufferAttribute;
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  });
  return g;
}

/**
 * Splits a joined geometry into one geometry per variant: each triangle goes
 * to the nearest variant centre (XZ), and each part is re-centred on the origin.
 */
function splitVariants(source: THREE.BufferGeometry, centres: ReadonlyArray<readonly [number, number]>): THREE.BufferGeometry[] {
  const g = source.index ? source.toNonIndexed() : source;
  const pos = g.getAttribute('position');
  const names = Object.keys(g.attributes);
  const buckets: number[][] = centres.map(() => []);
  for (let t = 0; t < pos.count / 3; t++) {
    let cx = 0;
    let cz = 0;
    for (let k = 0; k < 3; k++) {
      cx += pos.getX(t * 3 + k) / 3;
      cz += pos.getZ(t * 3 + k) / 3;
    }
    let best = 0;
    let bestD = Infinity;
    centres.forEach(([x, z], i) => {
      const d = (cx - x) ** 2 + (cz - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    buckets[best].push(t);
  }
  return buckets.map((tris, i) => {
    const part = new THREE.BufferGeometry();
    names.forEach((name) => {
      const src = g.getAttribute(name);
      const size = src.itemSize;
      const out = new Float32Array(tris.length * 3 * size);
      tris.forEach((t, j) => {
        for (let k = 0; k < 3; k++)
          for (let c = 0; c < size; c++) out[(j * 3 + k) * size + c] = src.getComponent(t * 3 + k, c);
      });
      part.setAttribute(name, new THREE.BufferAttribute(out, size));
    });
    // Centre each part on its own footprint and stand it on y = 0.
    part.computeBoundingBox();
    const bb = part.boundingBox!;
    part.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    part.computeBoundingBox();
    part.computeBoundingSphere();
    return part;
  });
}

/**
 * Extracts the single (joined) mesh of an optimised prop GLB, grounded at y=0.
 * Poly Haven packs several plant variants side by side in one file; pass
 * their centres (metres, in the file's XZ) to split them apart.
 */
function usePropMesh(path: string, opts: { alphaFoliage?: boolean; wind?: number; variants?: ReadonlyArray<readonly [number, number]> } = {}) {
  const gltf = useGLTF(path, true, true);
  return useMemo(() => {
    let found: THREE.Mesh | null = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
    const mesh = found as unknown as THREE.Mesh;
    const geometry = dequantize(mesh.geometry);
    geometry.applyMatrix4(mesh.matrixWorld);
    geometry.computeBoundingBox();
    geometry.translate(0, -geometry.boundingBox!.min.y, 0);
    const parts = opts.variants ? splitVariants(geometry, opts.variants) : [geometry];
    const material = (mesh.material as THREE.MeshStandardMaterial).clone();
    if (opts.alphaFoliage) {
      material.side = THREE.DoubleSide;
      material.alphaTest = 0.5;
      material.transparent = false;
    } else {
      correctOrganicMaterial(material);
    }
    if (opts.wind) addWind(material, opts.wind, false);
    return { geometry, parts, material };
  }, [gltf, opts.alphaFoliage, opts.wind, opts.variants]);
}

// ---------------------------------------------------------------------------
// Forest
// ---------------------------------------------------------------------------
const CONIFER_VARIANTS = 3;
/** Variant layout inside the Poly Haven files (node translations). */
const FERN_VARIANTS = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
const SHRUB_VARIANTS = [[0, 0], [0.46, 0], [0.85, 0], [1.23, 0]] as const;
const ROCK_VARIANTS = [[-2.8, -2.12], [0, -2.12], [3, -2.12], [-2.7, 1.58], [0.15, 1.48], [2.8, 1.58]] as const;
const ROCK_OPTS = { variants: ROCK_VARIANTS };
const FERN_OPTS = { alphaFoliage: true, wind: 0.05, variants: FERN_VARIANTS };
const SHRUB_OPTS = { alphaFoliage: true, wind: 0.05, variants: SHRUB_VARIANTS };
/**
 * Draw distances per quality. Trees fade into the fog well before treeDistance,
 * small props are only drawn near the player, and ground cover nearer still.
 */
const NEARBY = {
  low: { treeDistance: 150, propRadius: 50, fernRadius: 28, fernMax: 450, shrubRadius: 30, shrubMax: 60 },
  medium: { treeDistance: 185, propRadius: 65, fernRadius: 38, fernMax: 900, shrubRadius: 38, shrubMax: 110 },
  high: { treeDistance: 220, propRadius: 85, fernRadius: 48, fernMax: 1400, shrubRadius: 48, shrubMax: 180 },
};
const TREE_CELL = 50;

interface VegetationProps {
  scatter: ScatterItem[];
  shadows: boolean;
  runtime: WorldRuntime;
  quality: 'low' | 'medium' | 'high';
}

export const Vegetation: React.FC<VegetationProps> = ({ scatter, shadows, runtime, quality }) => {
  const gl = useThree((s) => s.gl);
  const byKind = useMemo(() => {
    const map: Record<ScatterKind, ScatterItem[]> = { conifer: [], fern: [], shrub: [], rocks: [], boulder: [], stump: [], log: [] };
    scatter.forEach((s) => map[s.kind].push(s));
    return map;
  }, [scatter]);

  const tex = useTexture({ barkDiff: VEGETATION_TEXTURES.bark.diff, barkNor: VEGETATION_TEXTURES.bark.nor, branch: VEGETATION_TEXTURES.branch });

  const conifer = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    tex.barkDiff.wrapS = tex.barkDiff.wrapT = THREE.RepeatWrapping;
    tex.barkNor.wrapS = tex.barkNor.wrapT = THREE.RepeatWrapping;
    tex.barkDiff.colorSpace = THREE.SRGBColorSpace;
    tex.branch.colorSpace = THREE.SRGBColorSpace;
    tex.branch.anisotropy = aniso;
    const bark = new THREE.MeshStandardMaterial({ map: tex.barkDiff, normalMap: tex.barkNor, roughness: 0.95, color: '#b8ab9c' });
    addWind(bark, 0.008, false);
    const needles = new THREE.MeshStandardMaterial({
      map: tex.branch,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.85,
      vertexColors: true,
      color: '#b4c29c',
    });
    addWind(needles, 0.008, true);
    const variants = Array.from({ length: CONIFER_VARIANTS }, (_, i) => buildConiferFoliage(101 + i * 37));
    return { trunk: buildTrunk(), variants, bark, needles };
  }, [tex.barkDiff, tex.barkNor, tex.branch, gl]);

  const coniferGroups = useMemo(() => {
    const groups: ScatterItem[][] = Array.from({ length: CONIFER_VARIANTS }, () => []);
    byKind.conifer.forEach((c, i) => groups[i % CONIFER_VARIANTS].push(c));
    return groups;
  }, [byKind]);

  const fern = usePropMesh(PROP_MODELS.fern, FERN_OPTS);
  const shrub = usePropMesh(PROP_MODELS.shrub, SHRUB_OPTS);
  const rocks = usePropMesh(PROP_MODELS.mossyRocks, ROCK_OPTS);
  const boulder = usePropMesh(PROP_MODELS.boulder);
  const stump = usePropMesh(PROP_MODELS.stump);
  const log = usePropMesh(PROP_MODELS.log);

  useFrame((_, dt) => {
    windUniform.value += dt;
  });

  useEffect(
    () => () => {
      [conifer.trunk, ...conifer.variants].forEach((g) => g.dispose());
      [conifer.bark, conifer.needles].forEach((m) => m.dispose());
    },
    [conifer]
  );

  const rockGroups = useMemo(() => splitItems(byKind.rocks, rocks.parts.length), [byKind, rocks]);
  const fernGroups = useMemo(() => splitItems(byKind.fern, fern.parts.length), [byKind, fern]);
  const shrubGroups = useMemo(() => splitItems(byKind.shrub, shrub.parts.length), [byKind, shrub]);

  const near = NEARBY[quality];
  return (
    <group>
      <ChunkedInstances items={byKind.conifer} geometry={conifer.trunk} material={conifer.bark} castShadow={shadows} cell={TREE_CELL} maxDistance={near.treeDistance} />
      {coniferGroups.map((items, i) => (
        <ChunkedInstances key={i} items={items} geometry={conifer.variants[i]} material={conifer.needles} castShadow={shadows} cell={TREE_CELL} maxDistance={near.treeDistance} />
      ))}
      {rocks.parts.map((g, i) => (
        <NearbyInstances key={'r' + i} items={rockGroups[i]} geometry={g} material={rocks.material} runtime={runtime} radius={near.propRadius} max={rockGroups[i].length} castShadow={shadows} sink={0.12} />
      ))}
      <NearbyInstances items={byKind.boulder} geometry={boulder.geometry} material={boulder.material} runtime={runtime} radius={near.propRadius} max={byKind.boulder.length} castShadow={shadows} sink={0.18} />
      <NearbyInstances items={byKind.stump} geometry={stump.geometry} material={stump.material} runtime={runtime} radius={near.propRadius} max={byKind.stump.length} castShadow={shadows} sink={0.05} />
      <NearbyInstances items={byKind.log} geometry={log.geometry} material={log.material} runtime={runtime} radius={near.propRadius} max={byKind.log.length} castShadow={shadows} sink={0.04} />
      {fern.parts.map((g, i) => (
        <NearbyInstances key={'f' + i} items={fernGroups[i]} geometry={g} material={fern.material} runtime={runtime} radius={near.fernRadius} max={Math.ceil(near.fernMax / fern.parts.length)} castShadow={false} sink={0.02} />
      ))}
      {shrub.parts.map((g, i) => (
        <NearbyInstances key={'s' + i} items={shrubGroups[i]} geometry={g} material={shrub.material} runtime={runtime} radius={near.shrubRadius} max={Math.ceil(near.shrubMax / shrub.parts.length)} castShadow={false} />
      ))}
    </group>
  );
};

function splitItems(items: ScatterItem[], n: number): ScatterItem[][] {
  const groups: ScatterItem[][] = Array.from({ length: n }, () => []);
  items.forEach((it, i) => groups[i % n].push(it));
  return groups;
}

/** Starts downloading world props as soon as the world chunk loads. */
export function preloadVegetation() {
  Object.values(PROP_MODELS).forEach((p) => useGLTF.preload(p, true, true));
}
