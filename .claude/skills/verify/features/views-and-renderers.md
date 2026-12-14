# Views and renderers

The scene shows either the home planet valley or, once a second world is seeded, the space Sector Map. Three renderers are available: classic 2D, Option A (2D valley with a 3D space orrery), and Option B (full 3D valley and space). The renderer choice is saved.

## Sub-features

- `view-space` opens the Sector Map from `#btn-view-space` ("Sector Map") or the `M` key, after space unlocks.
- `view-planet` returns to the valley from `#btn-view-planet` ("Zoom to Planet").
- `view-frontier` uses `#btn-view-frontier` ("★ Active") to return to the active frontier world. It shows only while the player inspects a sister world.
- `render-modes` switches renderers from any of three button sets that share `[data-render-mode="2d|optA|optB"]`: the HUD bar `#hud-render-bar` ("2D", "A · 3D Space", "B · Full 3D"), the System tab segment ("2D", "3D Space", "Full 3D"), and the Test panel ("2D Baseline", "Opt A · 3D Space", "Opt B · Full 3D"). The `V` key cycles 2d → optA → optB → 2d. URL hashes `#2d`, `#opta`/`#3da`, `#optb`/`#3db` also set it (see `system-test-panel.md`).
- `cam-controls` (3D only) gives drag/zoom and the `#gl-cam-zin`, `#gl-cam-zout`, and `#gl-cam-reset` buttons. `#gl-cam-mode` names the 3D view.
- `watch-mode`: see `system-shortcuts-watch-mode.md`.

## How to get to it (user POV)

- Use the pill buttons at the top right of the scene: renderer and space/planet.
- Use the keyboard shortcuts `V` and `M` while focus is on the page.
- Use the Viewport Renderer segment in System → Display & 3D.

## Driving it with gl.mjs

Preconditions:

- For space views, open `#btn-cheat-toggle`, click `[data-cheat="preset_space"]`, then `#cheat-close-btn`. `hud().citySize` reads "Empire · 2 Worlds".

- **Sector Map.** `preset_space` already opens it: `hud().bodyClass` contains `space-mode` and `activeTab` is `space-sector`. `#btn-view-planet` removes `space-mode`; `#btn-view-space` adds it back. `#btn-view-frontier` stays hidden. (observed on d34cc0a)
- **Full 3D in space.** Click `#hud-render-bar [data-render-mode="optB"]`. The button gets `active` and `#gl-cam-mode` reads "OPT B · 3D SPACE (WebGL2 3D) · Drag / Zoom". (observed on d34cc0a)
- **Full 3D on the planet.** Click `#btn-view-planet`. `#gl-cam-mode` reads "OPT B · 3D VALLEY (WebGL2 3D) · Drag / Zoom" and `#gl-cam-zin`, `#gl-cam-zout`, `#gl-cam-reset` are visible. (observed on d34cc0a)
- **Option A.** Click `[data-render-mode="optA"]` with space unlocked. The view switches to the Sector Map and `#gl-cam-mode` reads "OPT A · 3D ORRERY (WebGL2 3D) · Drag / Zoom". (observed on d34cc0a)
- **Persist.** `readSave().renderMode` is the last choice. After `page.reload()` the mode (`document.body.dataset.renderMode`) and the space view both survive. (observed on d34cc0a)
- **Real Three.js.** Run with `--cdn-three`, skip the tutorial, click optB, and poll for up to 10 s. `#gl-cam-mode` reads "OPT B · 3D VALLEY (Three.js r170) · Drag / Zoom" and `errors.json` is `[]`. (observed on d34cc0a)
- **Proof.** Take screenshots of each view and renderer. Visual jitter fixes need several frames: take 3 screenshots about 200 ms apart and compare the HUD text positions.

## Gotchas

- Without `--cdn-three`, 3D uses the offline shim. A bug that shows only with r170 is missed unless you run both.
- The `M` key does nothing until a world is seeded. (observed on d34cc0a)
- `#gl-cam-mode` keeps its last 3D text after switching back to 2D. Assert on it only while a 3D renderer draws the current view.
- After a reload in space mode `#crank-btn` is hidden, so wait for `#hud-money` instead of the crank button.
- Every renderer change shows a toast, for example "Classic 2D Painterly Canvas active." Option A without space toasts "Option A (3D Space + 2D Valley) set — use 🛠️ Test → 🚀 Space Empire to preview Space, or try B · Full 3D!"
