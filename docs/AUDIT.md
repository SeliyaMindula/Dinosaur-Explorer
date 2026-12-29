# Dinosaur Explorer: Codebase Audit and Preservation Checklist

Phase 1 audit of the original application (commit `e34afed`, before the cinematic upgrade), with a record of how each existing feature was kept.

## 1. Original architecture

| Area | Finding |
|---|---|
| Framework | Create React App 5 (`react-scripts 5.0.1`), webpack 5, Babel |
| Language | TypeScript 4.9.5, `strict: true` |
| UI | React 19.1, MUI 7.3 (`@mui/material`, `@mui/icons-material`), Emotion |
| Routing | None. A single page rendered `App → DinoList → Dino` |
| State | Local `useState` only (search term, diet filter, period filter, modal open) |
| Styling | MUI theme in `App.tsx` plus global `App.css` (gradient background, SVG skeleton pattern, Poppins font) |
| Analytics | `react-ga4`, measurement ID `G-N3CFGQH18Y`, one page view on load |
| Tests | `App.test.tsx`: 3 tests (title, subtitle, emoji title) |

### Original files

```
src/App.tsx          theme + header + <DinoList/>
src/DinoList.tsx     search (name + description), diet filter, period filter, active-filter chips, result count, empty state, grid
src/Dino.tsx         card (image, name, period, diet, height, weight, description) + "See More" dialog
                     (habitat, speed, discovery, fun facts)
src/data/dinosaurs.json   50 records
public/images/       50 dinosaur images
```

## 2. Dinosaur data inventory

- **50 records**, no duplicate names.
- **11 attributes, all present on every record:** `name, period, diet, height, weight, description, image, habitat, speed, discovery, funFacts[]`.
- **Periods:** Late Cretaceous 22, Late Jurassic 9, Early Cretaceous 9, Early Jurassic 4, Middle Jurassic 3, Late Triassic 3.
- **Diets:** Herbivore 25, Carnivore 21, Omnivore 3, Insectivore 1.
- **Measurements** are free text (`"9.8 feet"`, `"26,000 pounds"`, `"10 feet (standing)"`, `"80 mph (flying)"`). There is no length field.
- **Images** use absolute `/Dinosaur-Explorer/images/...` paths.

### Data issues found (reported, not "fixed" by inventing data)

| Issue | Action |
|---|---|
| Spinosaurus image path was `spinosaurus.jpeg`, but the file is `Spinosaurus.jpeg`. This 404s on GitHub Pages, which is case-sensitive. | **Fixed:** path casing only. A unit test now checks every image path against the real filename. |
| Pterodactyl, Quetzalcoatlus (pterosaurs), Plesiosaurus and Mosasaurus (marine reptiles) are not dinosaurs. | Kept as is. The About page explains this. |
| Some "height" values look like lengths (e.g. Cryolophosaurus "20 feet" height with "1,500 pounds"). | Not changed. They are shown as recorded, labelled as dataset estimates. Review them against a scientific source. |

## 3. Dependency report

| Package | Before | After | Why |
|---|---|---|---|
| react / react-dom | 19.1 | 19.1 | unchanged |
| @mui/material, icons | 7.3 | 7.3 | unchanged |
| react-ga4 | 2.1 | 2.1 | unchanged; now sends a page view per route |
| react-router-dom | none | 6.30 | routing (v6 works with CRA's Jest without polyfills) |
| three | none | 0.180 | 3D rendering |
| @react-three/fiber | none | 9.x | React renderer for three.js (React 19) |
| @react-three/drei | none | 10.x | GLTF loading, OrbitControls, progress, PerformanceMonitor |
| @types/three (dev) | none | 0.180 | types |

Not added on purpose: Howler (the Web Audio API covers what's needed), GSAP (CSS transitions are enough at this point), and a state library (a small `useSyncExternalStore` store is used for the world UI).

## 4. Deployment report

- `package.json`'s `homepage` is `https://SeliyaMindula.github.io/Dinosaur-Explorer`, so the build is served from `/Dinosaur-Explorer/`.
- `.github/workflows/node.js.yml` runs `npm ci`, `npm run build` and `npm test` on Node 18, 20 and 22, then deploys `build/` with `JamesIves/github-pages-deploy-action@v4`. It runs on push and PR to `master`. Unchanged.
- `npm run deploy` (gh-pages) is still available.
- **Routing strategy:** `HashRouter`. GitHub Pages can't rewrite deep links to `index.html`, so hash URLs (`/Dinosaur-Explorer/#/encyclopedia`) survive refreshes and shared links with no 404 hack. The site root is unchanged.
- **Asset paths:** all new assets go through `publicAsset()` in `src/lib/assets.ts`, which prefixes `process.env.PUBLIC_URL`. Nothing assumes the domain root.
- `CI=true npm run build` passes. The only warning is a missing source map inside `@mediapipe/tasks-vision` (a drei dependency), and CRA filters that warning out of its CI check.
- Note: the local git remote is `SeliyaMindula/CI-CD-TEST`, while `homepage` points to the `Dinosaur-Explorer` Pages site. Check that the deploy target is the repository you expect.

## 5. Preservation checklist

| # | Existing feature | Status | Where it lives now |
|---|---|---|---|
| 1 | All 50 dinosaur records | ✅ Kept; `dinosaurs.json` untouched apart from the Spinosaurus path casing | `src/data/dinosaurs.json`, read through `src/lib/dinosaurs.ts` (no copy) |
| 2 | Search by name **and description** | ✅ Same matching logic | `src/DinoList.tsx` |
| 3 | Diet filter (options from data) | ✅ | `src/DinoList.tsx` |
| 4 | Period filter (options from data) | ✅ Now in geological order | `src/DinoList.tsx` |
| 5 | Active filter chips with delete | ✅ | `src/DinoList.tsx` |
| 6 | "N dinosaurs found" count | ✅ Same wording | `src/DinoList.tsx` |
| 7 | "No dinosaurs found" empty state | ✅ Same wording | `src/DinoList.tsx` |
| 8 | Card: image, name, period, diet, height, weight, description | ✅ | `src/Dino.tsx` |
| 9 | "See More" dialog: habitat, speed, discovery, fun facts | ✅ Same button label, same fields | `src/Dino.tsx` |
| 10 | Image error fallback | ✅ Replaced imperative DOM injection with a React fallback (no emoji) | `src/components/DinoImage.tsx` |
| 11 | Responsive grid and dialog | ✅ Full-screen dialog on mobile | `src/Dino.tsx`, `src/DinoList.tsx` |
| 12 | Brand colours (forest green, sand/gold) | ✅ Evolved into the dark forest/fossil-gold palette | `src/theme.ts` |
| 13 | Title "Dinosaur Explorer" and subtitle | ✅ Home hero and footer | `src/pages/HomePage.tsx` |
| 14 | Google Analytics | ✅ Same ID, now one page view per route | `src/index.tsx`, `src/components/layout/Layout.tsx` |
| 15 | All 50 images | ✅ Used on cards, profiles, compare, hero | `public/images/` |
| 16 | GitHub Pages URL and base path | ✅ Root URL unchanged; hash routes for new pages | `src/App.tsx` |
| 17 | CI workflow and `npm run deploy` | ✅ Unchanged | `.github/workflows/node.js.yml` |
| 18 | Tests | ✅ Original intent kept (title, subtitle), plus 30 or more new tests | `src/**/*.test.ts(x)` |

## 6. Implementation status by phase

| Phase | Status |
|---|---|
| 1. Audit | ✅ This document |
| 2. Cinematic UI | ✅ Home, navigation, encyclopedia (sort, era, 3D-only, URL state), profiles, compare, about, 404 |
| 3. 3D viewer | ✅ Reusable `DinosaurViewer` with six CC0 animated models; clips detected at runtime |
| 4. Prehistoric World | ✅ First-person forest with terrain, river, mountains, instanced flora, fog, sky, audio, desktop and touch controls |
| 5. Behaviours | ✅ Pure-TS state machine (idle, walking, running, investigating, roaring), unit-tested |
| 6. Integration | ✅ Discover → inspect → 360° viewer → profile; "Find in the Prehistoric World" deep links |
| 7. Optimisation | ✅ Code-split 3D, lazy GLB loading, instancing, adaptive DPR, quality presets, distance culling, GPU disposal. Model compression is documented, not yet applied (models are about 300 KB each). |
| 8. Deployment | ✅ Production build checked at `/Dinosaur-Explorer/` with headless Chrome. ⏳ Live deploy happens when you push. |

### Remaining and future work

- Swap the stylised low-poly models for realistic, licensed PBR models (see `ASSET_PIPELINE.md`) and add models for more of the 50 species.
- Add licensed recorded audio (`public/audio/ambience/forest.mp3`, `public/audio/dinosaurs/<slug>-call.mp3`). The engine already picks these up.
- Fossil skeleton models: set `hasSkeleton` and `skeletonModelPath` in `dinosaurModels.json` and the viewer shows a Skeleton toggle.
- More environments (wetlands, river valley, grassland, volcanic) by adding a world config.
- Review the dataset values flagged in section 2 against a scientific source.
