import * as THREE from 'three';

/**
 * Turns an exported clip name such as "Armature|TRex_Walk" into a
 * user-facing label ("Walk"). Names without a prefix are returned as-is.
 */
export function clipLabel(name: string): string {
  const afterPipe = name.split('|').pop() ?? name;
  const parts = afterPipe.split('_');
  const label = parts.length > 1 ? parts[parts.length - 1] : afterPipe;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export interface ClipInfo {
  label: string;
  clip: THREE.AnimationClip;
}

/** Unique, ordered list of clips with friendly labels. Duplicated labels keep the first clip. */
export function describeClips(clips: THREE.AnimationClip[]): ClipInfo[] {
  const order = ['Idle', 'Walk', 'Run', 'Roar', 'Attack', 'Jump', 'Death'];
  const seen = new Map<string, ClipInfo>();
  clips.forEach((clip) => {
    const label = clipLabel(clip.name);
    if (!seen.has(label)) seen.set(label, { label, clip });
  });
  return Array.from(seen.values()).sort((a, b) => {
    const ia = order.indexOf(a.label);
    const ib = order.indexOf(b.label);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.label.localeCompare(b.label);
  });
}

/** First clip whose label matches one of the preferred labels, in order. */
export function findClip(clips: ClipInfo[], preferred: string[]): ClipInfo | undefined {
  for (const p of preferred) {
    const hit = clips.find((c) => c.label.toLowerCase() === p.toLowerCase());
    if (hit) return hit;
  }
  return undefined;
}

export interface NormalizeResult {
  scale: number;
  /** Translation (after scaling) that puts the model's feet at y=0 and centres it on x/z. */
  offset: THREE.Vector3;
  size: THREE.Vector3;
}

/**
 * Computes a uniform scale so the model's bounding-box height equals
 * `targetHeight` (or, with `fitSize`, so its largest dimension equals it).
 * Skinned meshes are measured in their bind pose including bone transforms.
 */
export function computeNormalization(root: THREE.Object3D, target: { height?: number; fitSize?: number }): NormalizeResult {
  root.updateMatrixWorld(true);
  // `precise` measures actual (bone-transformed) vertices. The cached
  // SkinnedMesh bounding box can be badly inflated for some exports
  // (e.g. the Triceratops GLB reports 2× its real height).
  const box = new THREE.Box3().setFromObject(root, true);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  let scale = 1;
  if (target.height && size.y > 0) scale = target.height / size.y;
  else if (target.fitSize) scale = target.fitSize / Math.max(size.x, size.y, size.z, 1e-6);
  const offset = new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale);
  return { scale, offset, size: size.multiplyScalar(scale) };
}

/**
 * Corrects material values that FBX→glTF converters commonly get wrong for
 * organic surfaces (e.g. metallicFactor 0.4 on skin, which renders almost
 * black without an environment map). Only touches materials without
 * metalness/roughness texture maps, so properly authored PBR assets are left
 * untouched. Idempotent: safe on materials shared between clones.
 */
export function correctOrganicMaterial(material: THREE.Material): void {
  const m = material as THREE.MeshStandardMaterial;
  if (!m.isMeshStandardMaterial || m.userData.organicCorrected) return;
  if (!m.metalnessMap) m.metalness = Math.min(m.metalness, 0.02);
  if (!m.roughnessMap) m.roughness = Math.max(m.roughness, 0.78);
  m.userData.organicCorrected = true;
}

/** Enables shadows and tidies materials for a loaded model. */
export function prepareModel(root: THREE.Object3D, shadows: boolean): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(correctOrganicMaterial);
      // Skinned meshes animate outside their static bounds; avoid popping.
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) mesh.frustumCulled = false;
    }
  });
}
