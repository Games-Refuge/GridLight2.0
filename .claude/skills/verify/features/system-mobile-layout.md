# Mobile layout

At widths up to 900 px (or up to 960 px when the height is at most 520 px) the scene and console stack vertically and a toolbar `#mobile-view-bar` appears under the console header. It splits the screen between map and console and collapses the secondary gauges. The dispatch log shrinks to its latest line and expands on tap.

## Sub-features

- `mob-split` sets `body[data-mob-split]` from `[data-mob-split="map|split|console"]` ("Map", "Split", "Console"). The active button has `active`. The choice is not saved.
- `mob-gauges` toggles `body.mob-gauges-collapsed` from `#btn-mob-gauges`, whose text is "Gauges ▾" (expanded) or "Gauges ▸" (collapsed) and whose `aria-pressed` follows. Collapsed hides the battery and telemetry strips.
- `mob-gauges-auto` collapses the gauges automatically on Map split, on the Policy, Market, Ladder, and System tabs, and in short landscape (width ≤ 960 and height ≤ 520). Switching tab or split re-applies this, overriding a manual toggle.
- `mob-log` shows only `.dispatch-line.latest`; a tap on `#dispatch-log` toggles `mob-expanded` to show all four lines (only at width ≤ 960).
- In landscape (height ≤ 520) the split buttons are hidden and only the Gauges button shows.

## How to get to it (user POV)

- Open the game on a phone, or narrow the window below 900 px.

## Driving it with gl.mjs

Preconditions:

- Run with `--mobile` (iPhone 13 emulation: 390 × 664 viewport, touch). Fresh save, tutorial skipped.

- **Toolbar.** `#mobile-view-bar` and `.mob-split-group` are visible, `data-mob-split` is `split`, `#btn-mob-gauges` reads "Gauges ▾". The scene is 239 px tall and the console 425 px. (observed on d34cc0a)
- **Map.** Click `[data-mob-split="map"]`: scene 425 px, console 239 px, gauges auto-collapse ("Gauges ▸", `aria-pressed="true"`, `#battery-meter-group` hidden). (observed on d34cc0a)
- **Console.** Click `[data-mob-split="console"]`: scene 126 px, console 538 px, gauges expanded. **Split** returns to 239/425. (observed on d34cc0a)
- **Manual gauges.** Click `#btn-mob-gauges`: "Gauges ▸" and the battery group hides. Click again: "Gauges ▾" and it shows. (observed on d34cc0a)
- **Tab auto-collapse.** Open the System tab: collapsed. Back to Dispatch: expanded. (observed on d34cc0a)
- **Log.** One dispatch line is visible; click `#dispatch-log`: it gets `mob-expanded` and four lines show. (observed on d34cc0a)
- **Crank.** `page.locator('#crank-btn').tap()` cranks (money above $0). (observed on d34cc0a)
- **Toast.** `#event-toast` sits near the top (about 78–90 px from the top in Split). In Console split CSS moves it to the bottom. (top observed on d34cc0a; Console placement from code, not run)
- **Landscape.** A 844 × 390 viewport hides `.mob-split-group` and keeps the gauges collapsed. (from code, not run: `gl.mjs --mobile` is portrait only; set `page.setViewportSize` in the steps)

## Gotchas

- Before the tutorial is skipped, the gauges are hidden by the tutorial itself, not by `mob-gauges-collapsed`.
- On desktop the game still toggles `body.mob-gauges-collapsed` on tab changes; it only has an effect inside the mobile media queries.
- Split choice resets to `split` on reload.
