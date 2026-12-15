# Keyboard shortcuts and Watch Mode

Four keys work anywhere outside a text field: `W` toggles Watch Mode, `V` cycles the renderer, `M` flips between the Sector Map and the planet once space is unlocked, and Shift+D toggles the Test panel. Watch Mode hides the console for a full-screen scene and asks for a screen wake lock.

## Sub-features

- `key-w` toggles Watch Mode. So do `#hud-watch-btn` ("Watch Mode · W" / "Exit Watch · W") and the System checkbox `#opt-watch-toggle`; all three stay in sync.
- `watch-mode` adds `body.watch-mode`, hides `#console`, centres the HUD, stops any crank hold, and requests `navigator.wakeLock` when available. It is not saved.
- `key-v` cycles 2d → optA → optB → 2d with the same toasts as the renderer buttons.
- `key-m` (space unlocked only) opens the Sector Map from the planet; from the Sector Map it zooms to the selected sister world, or to the active frontier.
- `key-shift-d` toggles the Test panel (see `system-test-panel.md`).
- Keys are ignored while focus is in an `INPUT`, `TEXTAREA`, or content-editable element, and `W`/`V`/`M` are ignored with any modifier.
- Space or Enter on the focused `#crank-btn` holds the crank (see `crank-and-buy.md`).

## How to get to it (user POV)

- Press the keys with the page focused. The System tab's Display header lists them: "Shortcuts: V · W · Shift+D".

## Driving it with gl.mjs

Preconditions:

- Fresh save, tutorial skipped, focus on the page (`page.locator('#crank-btn').focus()`).

- **W on.** `page.keyboard.press('w')`. `hud().bodyClass` contains `watch-mode`, `#console` is hidden, `#hud-watch-btn` reads "Exit Watch · W", and `#opt-watch-toggle` is checked. (observed on d34cc0a)
- **W off.** Click `#hud-watch-btn` (or press `w`): `watch-mode` is gone and the button reads "Watch Mode · W". (observed on d34cc0a)
- **Checkbox.** `#opt-watch-toggle` `.check({ force: true })` in the System tab turns it on the same way. (observed on d34cc0a)
- **V.** Three presses give `body[data-render-mode]` optA, optB, 2d, with toasts "Option A (3D Space + 2D Valley) set — use 🛠️ Test → 🚀 Space Empire to preview Space, or try B · Full 3D!", "Option B: Full 3D Valley + Space active — drag to orbit, wheel to zoom!", "Classic 2D Painterly Canvas active." (observed on d34cc0a)
- **M locked.** Before space unlocks, `m` changes nothing. (observed on d34cc0a)
- **M unlocked.** After `preset_space` (which opens the Sector Map), `m` drops `space-mode` (zoom to frontier) and a second `m` adds it back. (observed on d34cc0a)
- **Text fields.** Focus `#save-code-box` and type `wvm`: the box holds "wvm" and neither Watch Mode nor the renderer changes. (observed on d34cc0a)

## Gotchas

- In Watch Mode the Crank button and scene holds are blocked, but a single tap or click on the valley still cranks once (observed: $0.00 → $0.53 from one click on `#scene-canvas`). Only the hold repeat is disabled.
- Opening the Test panel turns Watch Mode off.
- The wake lock request fails silently in headless Chromium; there is nothing to assert on.
