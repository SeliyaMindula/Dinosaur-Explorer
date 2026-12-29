# Dinosaur Explorer

A cinematic dinosaur encyclopedia with interactive 3D models, plus a separate first-person **Prehistoric World** to explore.

Live site: https://seliyamindula.github.io/Dinosaur-Explorer/

| Route | What it is |
|---|---|
| `#/` | Cinematic home page: featured dinosaur, collection stats, periods and diets |
| `#/encyclopedia` | All 50 species: search, filter (diet, period, era, 3D only), sort; filters live in the URL |
| `#/dinosaurs/:slug` | Profile: interactive 3D viewer (where a model exists), field data, discovery, fun facts, related species |
| `#/compare` | Compare up to 4 species, with a to-scale height chart (`?d=slug,slug`) |
| `#/world` | First-person Prehistoric Forest (`?focus=slug` starts next to a habitat) |
| `#/about` | About the data, models and world |

**Tech:** React 19, TypeScript, MUI 7, React Router 6 (HashRouter for GitHub Pages), three.js, React Three Fiber and drei.

**Docs:** [Audit and preservation checklist](docs/AUDIT.md) · [3D and audio asset pipeline (Blender)](docs/ASSET_PIPELINE.md)

### Project structure

```
src/data/            dinosaurs.json (source of truth), dinosaurModels.json (3D model registry)
src/lib/             typed data access, measurement parsing, asset paths, device checks
src/pages/           route pages
src/components/      layout, image, badges, compare tray
src/three/shared/    GLB loading/normalisation, animation clip player
src/three/viewer/    reusable DinosaurViewer (canvas, loader, model, camera, toolbar, loading, errors)
src/three/world/     Prehistoric World: config, behaviour state machine, player controller,
                     actors, environment, audio, HUD/menus, mobile controls
```

### Prehistoric World controls

Desktop: **WASD** move · **Mouse** look · **Shift** sprint · **Space** jump · **E** inspect · **Esc** menu.
Touch: left joystick to move, drag on the right to look, buttons for sprint, jump and inspect.

---

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).
