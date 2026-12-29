/**
 * Centralised asset path resolution.
 *
 * The app is deployed to GitHub Pages under a sub-path (see `homepage` in
 * package.json), so every static asset must be resolved against
 * `process.env.PUBLIC_URL` rather than the domain root.
 */
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');

/** Resolve a path relative to the `public/` folder, e.g. `models/dinosaurs/x.glb`. */
export function publicAsset(relativePath: string): string {
  if (/^(https?:)?\/\//.test(relativePath) || relativePath.startsWith('data:')) {
    return relativePath;
  }
  // Paths already prefixed with the public URL (as in dinosaurs.json) are kept.
  if (PUBLIC_URL && relativePath.startsWith(PUBLIC_URL + '/')) {
    return relativePath;
  }
  return `${PUBLIC_URL}/${relativePath.replace(/^\//, '')}`;
}

export const ASSET_DIRS = {
  dinosaurModels: 'models/dinosaurs',
  environmentModels: 'models/environments',
  propModels: 'models/props',
  audio: 'audio',
  images: 'images',
} as const;

export const BRAND_IMAGE = publicAsset('Dinosaur-Explorer.png');
