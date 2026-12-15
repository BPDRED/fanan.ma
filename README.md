# Montlhéry Studio

[Open the interactive 3D viewer](https://bpdred.github.io/montlhery-studio/)

Drag to orbit and pinch to zoom. Hold one finger still until Pan appears, then slide it to move the view. Two fingers can also hold to pan. On desktop, use Shift-drag, right-drag or the pan tool. Use the slider to open the chest, then drag the top lid or drop front vertically. Upper box brings out the hinged box. Drag its lid or tap to toggle. The fixed corner chest returns to the set. Select a piece directly or choose one in Customize. The drawer contains 20 fitted capsule positions and two sleeves. Selecting a capsule presents a black and gold pair. The shelf can display grey espresso cups, Pepita porcelain or a silver 911.

The page uses WebGL 2. Textures and lighting are embedded. A separate compressed vehicle file loads in the background. The viewer keeps a still from the studio camera on screen until the fully textured model is ready. The grey cube changes to the active leather colour when ready. Trying to move the model before then shows a rotating cube over the still. Lower detail settings remain available in Customize.

Serve the contents of `docs` together, or embed the deployed page in an iframe with fullscreen enabled. To rebuild, run `npm ci` and `npm run build` in `Source`. The build also creates an offline HTML viewer. Optional `npm run models` and `npm run cad` generate model files for local editing.

This visual reconstruction uses estimated dimensions and a proposed drawer layout. The car is an adaptation of Lionsharp Studios / Karol Miklas’s Carrera 4S under CC BY-SA 4.0. See [credits](CREDITS.md) for sources, modifications and licenses.
