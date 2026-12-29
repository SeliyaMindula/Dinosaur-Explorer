import { publicAsset } from '../../lib/assets';

/**
 * Every file the Prehistoric World loads, in one place.
 * All third-party assets are CC0 (public domain). See docs/ASSET_PIPELINE.md.
 */
const t = (p: string) => publicAsset(`textures/${p}`);

export const TERRAIN_TEXTURES = {
  /** Splat channel R: mossy forest floor (base layer). */
  moss: { diff: t('terrain/forest_leaves_02_diff.webp'), nor: t('terrain/forest_leaves_02_nor.webp') },
  /** Splat channel G: lush low plants on soil. */
  lush: { diff: t('terrain/brown_mud_leaves_01_diff.webp'), nor: t('terrain/brown_mud_leaves_01_nor.webp') },
  /** Splat channel B: wet riverbank mud. */
  mud: { diff: t('terrain/brown_mud_02_diff.webp'), nor: t('terrain/brown_mud_02_nor.webp') },
  /** Splat channel A: mossy rock on steep slopes and mountains. */
  rock: { diff: t('terrain/mossy_rock_diff.webp'), nor: t('terrain/mossy_rock_nor.webp') },
};

export const VEGETATION_TEXTURES = {
  bark: { diff: t('vegetation/fir_bark_diff.webp'), nor: t('vegetation/fir_bark_nor.webp') },
  /** Baked conifer branch card (colour + alpha). */
  branch: t('vegetation/conifer_branch.webp'),
};

export const WATER_NORMALS = t('water/water_normals.webp');

export const SKY_HDRI = publicAsset('hdri/misty-morning-sky-2k.hdr');

export const PROP_MODELS = {
  fern: publicAsset('models/props/fern.glb'),
  shrub: publicAsset('models/props/shrub.glb'),
  mossyRocks: publicAsset('models/props/mossy-rocks.glb'),
  boulder: publicAsset('models/props/boulder.glb'),
  stump: publicAsset('models/props/tree-stump.glb'),
  log: publicAsset('models/props/fallen-trunk.glb'),
};

export const WORLD_ASSET_CREDITS = [
  { what: 'Ground textures (forest_leaves_02, brown_mud_leaves_01, brown_mud_02, mossy_rock)', who: 'Poly Haven', license: 'CC0', url: 'https://polyhaven.com/textures' },
  { what: 'Sky HDRI (kloofendal_misty_morning_puresky)', who: 'Poly Haven', license: 'CC0', url: 'https://polyhaven.com/a/kloofendal_misty_morning_puresky' },
  { what: 'Fern, shrub, mossy rocks, boulder, tree stump, fallen trunk', who: 'Poly Haven', license: 'CC0', url: 'https://polyhaven.com/models' },
  { what: 'Fir bark texture (Bark014)', who: 'ambientCG', license: 'CC0', url: 'https://ambientcg.com/view?id=Bark014' },
  { what: 'Water normal map', who: 'three.js examples', license: 'MIT', url: 'https://github.com/mrdoob/three.js' },
  { what: 'Fir branch card texture', who: 'Generated procedurally for this project', license: 'original work', url: '' },
];
