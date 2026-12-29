import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const smoothed = new WeakSet<THREE.BufferGeometry>();

/**
 * Welding can leave vertices that only touch zero-area triangles, which gives a
 * zero-length normal. normalize() of that is NaN in the shader, and one NaN
 * pixel is enough for bloom to black out the whole frame. Replace them.
 */
function sanitizeNormals(g: THREE.BufferGeometry): void {
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i);
    const y = n.getY(i);
    const z = n.getZ(i);
    const len = Math.hypot(x, y, z);
    if (!Number.isFinite(len) || len < 1e-6) n.setXYZ(i, 0, 1, 0);
  }
  n.needsUpdate = true;
}

/**
 * Low-poly exports are flat-shaded (every face has its own vertices), which
 * reads as faceted and game-like. For meshes without textures, weld
 * coincident vertices (respecting skin weights) and recompute smooth normals,
 * giving an organic surface. Textured meshes are left untouched, so authored
 * normals and UV seams on realistic assets are never altered.
 * Mutates geometry in place (cached), so call it on the source GLTF scene.
 */
export function smoothUntexturedMeshes(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || smoothed.has(mesh.geometry)) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (mats.some((m) => (m as THREE.MeshStandardMaterial).map || (m as THREE.MeshStandardMaterial).normalMap)) return;
    const source = mesh.geometry;
    const g = source.clone();
    g.deleteAttribute('normal');
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    const welded = mergeVertices(g, 1e-4);
    welded.computeVertexNormals();
    sanitizeNormals(welded);
    smoothed.add(welded);
    mesh.geometry = welded;
    mats.forEach((m) => ((m as THREE.MeshStandardMaterial).flatShading = false));
  });
}

