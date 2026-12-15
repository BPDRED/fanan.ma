# Fanan · Montlhéry

[Open the interactive 3D viewer](https://bpdred.github.io/fanan.ma/)

Drag to orbit and pinch to zoom. Hold one finger still until Pan appears, then slide it to move the view. Two fingers can also hold to pan. On desktop, use Shift-drag, right-drag or the pan tool. Tap the chest or let the introduction open it. Drag the lid or drop front vertically. Tap or drag the clasp to swing it. Tap the lower drawer to extend or retract it. Select the leather box behind the cups to inspect it. Drag its lid or tap to toggle. The fixed corner chest returns to the set. Select a piece directly or choose one in Customize. The drawer contains 20 fitted capsule positions and two sleeves. Selecting a capsule presents a black and gold pair. The shelf can display grey espresso cups, Pepita porcelain or a silver 911.

The page uses WebGL 2. Textures and lighting are embedded. A separate compressed vehicle file loads in the background. The viewer keeps a still from the studio camera on screen until the fully textured model is ready. The grey cube changes to the active leather colour when ready. Trying to move the model before then shows a rotating cube over the still. Lower detail settings remain available in Customize.

Serve the contents of `docs` together, or embed the deployed page in an iframe with fullscreen enabled. To rebuild, run `npm ci` and `npm run build` in `Source`. The build also creates an offline HTML viewer. The Fanan icon and wordmark are separate SVGs in Source/brand. After changing the artwork run `npm run brand` before building to regenerate the packaging textures. Optional `npm run models` and `npm run cad` generate model files for local editing.

This visual reconstruction uses estimated dimensions and a proposed drawer layout. The car is an adaptation of Lionsharp Studios / Karol Miklas’s Carrera 4S under CC BY-SA 4.0. See [credits](CREDITS.md) for sources, modifications and licenses.
