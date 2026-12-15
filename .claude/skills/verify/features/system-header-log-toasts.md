# Console header, dispatch log, and toasts

The console header shows the game title, a world tag, the "⚙️ Sys" and "🛠️ Test" buttons, and an autosave indicator. Under it the dispatch log (`#dispatch-log`) shows the four latest game messages. Short notices appear as a toast (`#event-toast`) over the scene.

## Sub-features

- `hdr-world-tag` (`#console-world-tag`) reads "Utility Dispatch" before any world is seeded, "World #<n> · <biome>" after, and "World #<n> · <biome>" of the inspected sister world while inspecting one.
- `hdr-sys` and `hdr-test`: `#btn-header-system` (see `console-tabs.md`) and `#btn-cheat-toggle` (see `system-test-panel.md`).
- `hdr-autosave` (`#autosave-indicator`) reads "Saved", and "Saved ✓" for 1.4 s after Save Now or a successful import. Autosaves do not change it.
- `log-lines` renders the last four entries of the saved `dispatchLog` (the save keeps six) as `.dispatch-line`, the newest with class `latest`, each prefixed "> ". Repeated identical lines are dropped. `role="log"`, `aria-live="polite"`.
- `toast` sets `#event-toast` text and class `visible`, then removes `visible` 3.6 s after the latest toast. `role="status"`. A new toast replaces the old text at once.

## How to get to it (user POV)

- Always visible at the top of the console (Watch Mode hides it with the console).

## Driving it with gl.mjs

Preconditions:

- Fresh save, tutorial skipped.

- **Fresh log.** Within a few seconds the four lines are "·", "> Welcome to Gridlight. Settlement population: 8.", "> Hand dynamo engaged. First cottage windows lit." (after a crank), and "> First dawn over the valley. Daylight cycle active." with the last one `latest`. (observed on d34cc0a)
- **Saved log.** After `preset_space`, `readSave().dispatchLog` has six entries ending "> [Playtest] Space Empire online (1 Sister World + Frontier).", while the page shows the last four, newest "> Orbital Laser Relay & Sector Starmap online! Press [M] or click Sector Map.". The page's lines come from live state and can be newer than the stored ones until the next save. (observed on d34cc0a)
- **World tag.** "Utility Dispatch" on a fresh save; "World #2 · Tidal Archipelago" after `preset_space`. (observed on d34cc0a)
- **Autosave indicator.** Click `#btn-save-now`: "Saved ✓" (observed on d34cc0a in `recipes/save-and-transfer.mjs`), back to "Saved" 1.4 s later (from code, not run).
- **Toast lifecycle.** Click `#btn-save-now`: `#event-toast` has class `visible` and text "Game saved to browser storage."; 3.9 s later the class is gone (text stays). (observed on d34cc0a)

## Gotchas

- The toast text stays in the DOM after it fades. Check the `visible` class, not just the text, when asserting a toast is showing.
- Many systems toast (medals, renderer changes, cheats). Read the toast right after the action you care about.
- `#dispatch-log` lines are rebuilt only when the last four change, so polling them is cheap but `latest` moves.
