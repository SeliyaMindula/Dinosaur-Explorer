# 3D and Audio Asset Pipeline

How to add or replace dinosaur models, environment assets and sounds.

## Folder layout

```
public/models/dinosaurs/      <slug>.glb               one file per species
public/models/dinosaurs/      <slug>-skeleton.glb      optional fossil skeleton
public/models/environments/   <name>.glb               terrain, set pieces (future)
public/models/props/          <name>.glb               world ground cover and rocks (fern, shrub, boulder...)
public/textures/terrain/      <id>_diff/_nor.webp      terrain splat layers
public/textures/vegetation/   fir_bark_*, conifer_branch.webp
public/textures/water/        water_normals.webp
public/hdri/                  misty-morning-sky-2k.hdr sky and image-based lighting
public/audio/ambience/        forest.mp3               optional looped bed
public/audio/dinosaurs/       <slug>-call.mp3          optional, played when the animal roars
```

`<slug>` is the dinosaur's name in lowercase with hyphens, for example `tyrannosaurus-rex` or `parasaurolophus` (see `toSlug()` in `src/lib/dinosaurs.ts`).

## Registering a model

Add an entry to `src/data/dinosaurModels.json`. The dinosaur's encyclopedia record itself isn't changed.

```json
"spinosaurus": {
  "modelPath": "models/dinosaurs/spinosaurus.glb",
  "availableAnimations": ["Idle", "Walk", "Run", "Roar"],
  "hasSkeleton": false,
  "yawOffset": 0,
  "credit": { "title": "…", "author": "…", "license": "CC0 1.0 / CC BY 4.0 …", "source": "https://…" }
}
```

- `modelPath` is relative to `public/`. It's resolved against the GitHub Pages base path automatically.
- Animation clips are detected from the GLB at runtime. `availableAnimations` is documentation only, and the UI never shows a clip the file doesn't contain. Clip names are shortened for display: `Armature|TRex_Walk` becomes **Walk**.
- `yawOffset` (radians) corrects models whose head doesn't point along +Z.
- To add the species to the Prehistoric World, add a habitat to `HABITATS` in `src/three/world/worldConfig.ts`.

A unit test fails if a registered model file is missing or the slug doesn't match a dinosaur.

## Blender workflow

Blender isn't installed on the development machine, so the current models are used as published. This is the procedure for preparing new ones.

1. **Get a properly licensed model.** Use CC0, CC BY (with credit) or a purchased licence that allows web redistribution. Never use assets ripped from games.
2. **Import** it in Blender 4.x (`File → Import → FBX/glTF/OBJ`).
3. **Check the mesh.** Apply transforms (`Ctrl+A → All Transforms`). Recalculate normals (`Shift+N`). Remove loose geometry. Aim for 10–40k triangles for the viewer and under 15k for in-world animals.
4. **Materials.** Use Principled BSDF only: base colour, normal, roughness, optional metallic (skin should be **metallic 0**). Pack textures at 2K or less, 1K for world animals.
5. **Rig.** Use a single armature with skinned weights (no more than 4 influences per vertex).
6. **Animate.** Give each action a clear name (`Idle`, `Walk`, `Run`, `Roar`, `Attack`) and push each to the NLA so it exports as a separate clip. Make looping clips seamless.
7. **Origin and scale.** Put the origin between the feet at ground level and use metres. Face **+Z** (in Blender that means facing −Y, because the glTF exporter converts Z-up to Y-up).
8. **Export** with `File → Export → glTF 2.0`: format *glTF Binary (.glb)*, include *Selected Objects*, *Apply Modifiers*, *Animation* (NLA tracks) and *Skinning*. Compression is covered below.
9. **Test** by registering the file, running `npm start` and opening `#/dinosaurs/<slug>`. Check scale, facing, every clip, and that it appears in the world.

### Compression (optional, recommended for files over 1 MB)

The loader already supports **Draco** and **Meshopt** geometry. The Draco decoder is downloaded only when a Draco file is loaded, and the Meshopt decoder is bundled. Using `gltf-transform`:

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
# or KTX2/Basis textures (needs KTX-Software installed):
npx @gltf-transform/cli uastc in.glb out.glb
```

KTX2 textures also need a `KTX2Loader` registered in `src/three/shared/useDinosaurModel.ts`, which needs the transcoder files copied into `public/`. That isn't set up yet because the current models have no textures.

## Runtime material correction

Some FBX→glTF converters export organic surfaces with `metallicFactor ≈ 0.4`, which renders almost black without an environment map. `correctOrganicMaterial()` in `src/three/shared/modelUtils.ts` clamps metalness to ≤0.02 and roughness to ≥0.78 on materials **without** metalness or roughness texture maps. Properly authored PBR assets aren't affected. The better fix is in Blender (step 4).

## Current models

| Species | File | Clips | Source | Licence |
|---|---|---|---|---|
| Tyrannosaurus Rex | `tyrannosaurus-rex.glb` | Idle, Walk, Run, Attack, Jump, Death | [Quaternius via Poly Pizza](https://poly.pizza/m/UYtneO5FpF) | CC0 1.0 |
| Velociraptor | `velociraptor.glb` | same | [Quaternius](https://poly.pizza/m/cnlGH2UcDd) | CC0 1.0 |
| Triceratops | `triceratops.glb` | same | [Quaternius](https://poly.pizza/m/IGvrUqGrRM) | CC0 1.0 |
| Stegosaurus | `stegosaurus.glb` | same | [Quaternius](https://poly.pizza/m/eFcNbOlpvl) | CC0 1.0 |
| Parasaurolophus | `parasaurolophus.glb` | same | [Quaternius](https://poly.pizza/m/KeeQrrouRK) | CC0 1.0 |
| Apatosaurus | `apatosaurus.glb` | Idle, Walk, Run, Attack, Jump, Death\* | [Quaternius](https://poly.pizza/m/fvo0x8Zk3z) | CC0 1.0 |

\* The Apatosaurus file names its death clip `Stegosaurus_Death`. The runtime label is still "Death".

These are stylised low-poly models. They're real, rigged and animated, but they aren't scientific reconstructions, and the UI says so next to every viewer. To get the photoreal look the design brief describes, replace them with realistic, licensed PBR models using the workflow above. No code changes are needed.

## World environment assets

Paths live in `src/three/world/worldAssets.ts`, and its `WORLD_ASSET_CREDITS` list is shown on the About page.

| Asset | Source | Licence |
|---|---|---|
| Terrain layers: forest_leaves_02, brown_mud_leaves_01, brown_mud_02, mossy_rock (1k, webp) | [Poly Haven](https://polyhaven.com/textures) | CC0 |
| Sky and lighting: kloofendal_misty_morning_puresky (2k HDR) | [Poly Haven](https://polyhaven.com/a/kloofendal_misty_morning_puresky) | CC0 |
| fern_02, shrub_03, rock_moss_set_01, namaqualand_boulder_02, tree_stump_01, dead_tree_trunk | [Poly Haven](https://polyhaven.com/models) | CC0 |
| Fir bark: Bark014 | [ambientCG](https://ambientcg.com/view?id=Bark014) | CC0 |
| Water normals | three.js r180 examples | MIT |
| Conifer branch card | generated procedurally for this project | original |

How the props were processed: `gltf-transform optimize --compress meshopt --texture-compress webp`, followed by a simplify pass (error 0.01–0.02). Watch for these:

- **Alpha:** Poly Haven's 1k glTF downloads link a JPG diffuse without alpha. For foliage, download the separate `*_alpha_1k` map and pack it into the diffuse as RGBA webp. Otherwise the leaf cards render as solid slabs.
- **Variants:** several Poly Haven files contain multiple variants laid out side by side (4 ferns, 4 shrubs, 6 rocks). `optimize` joins them into one mesh, and `usePropMesh(..., { variants })` in `Vegetation.tsx` splits them again by their original node positions.
- **Quantised meshes:** the files use KHR_mesh_quantization, so geometry is dequantised to Float32 before any node transform is baked in.

The heaviest props were then simplified again for performance with `gltf-transform simplify --ratio 0.3–0.45 --error 0.004–0.01` followed by `gltf-transform meshopt`. The fallen trunk went from 6.1k to 1.8k triangles, the stump from 3.3k to 1.3k, the boulder from 2.9k to 1.2k and the fern set from 2.5k to 1.1k. Their normal maps keep the surface detail.

Trees are not photoscans. Poly Haven's fir_tree_01 is about 7.8 million polygons. The conifers are instanced card trees, built at runtime.

## Audio

All sound is optional and starts only after the user clicks **Enter the forest**:

- Wind, river and footsteps are synthesised with the Web Audio API (`src/three/world/audio/AudioEngine.ts`), so no recordings are needed.
- If `public/audio/ambience/forest.mp3` exists, it's looped under the synthesised ambience.
- If `public/audio/dinosaurs/<slug>-call.mp3` exists, it plays when that species roars. Volume falls off with distance.
- Use properly licensed recordings (for example CC0 from freesound.org) and keep files under about 500 KB (mono, 96–128 kbps).

## Site images and icons

- **Dinosaur images** (`public/images/`): run `npm run images` after adding or replacing one. It writes WebP copies at 480 px and 1200 px (never upscaled) to `public/images/opt/` and lists them in `src/data/imageVariants.json`. Components use them through `src/lib/images.ts`, so cards download the small copy. The originals are not changed and stay the fallback.
- **Section artwork** (`public/images/site/`) and the social preview image `public/og-image.jpg` (1200×630) are renders of the site's own Prehistoric World on high quality, with the interface hidden. The home hero is the Apatosaurus scene, the Prehistoric World image is two Stegosaurus across the river, and the inner-page headers are forest and river views.
- **Icons**: `favicon.svg`, `favicon.ico` (16/32/48), `logo192.png`, `logo512.png`, `apple-touch-icon.png` (180) and `icon-maskable-512.png` share one original mark: a gold three-toed track on a dark forest tile.
