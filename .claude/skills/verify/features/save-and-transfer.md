# Save, export, import, wipe

Progress autosaves to browser storage every 5 s and when the page hides. In the System tab ("Save & Data" section) the player can save at once, export a signed `GLS2.` code, import a code, and wipe the save after a two-click confirm.

## Sub-features

- `save-auto` writes the save every 5 s, when the tab becomes hidden, and on `pagehide`. `#autosave-indicator` reads "Saved" and does not change for autosaves.
- `save-now` saves through `#btn-save-now`. `#autosave-indicator` reads "Saved ✓" for 1.4 s and the toast reads "Game saved to browser storage."
- `save-export` writes a `GLS2.<base64 JSON>.<sig>` code into `#save-code-box`, selects it, and tries to copy it to the clipboard.
- `save-import` loads the code in `#save-code-box`, saves it, and toasts "Save imported successfully!". A wrong code toasts "Invalid save code." and changes nothing. Import never shows the offline modal.
- `save-wipe` resets to a fresh hamlet: the first click on `#btn-wipe-save` changes its text to "Confirm Wipe?" for 4 s, and a second click inside that window wipes and toasts "Save wiped. Welcome back to the dark hamlet."
- `save-offline`: see `system-offline-earnings.md`.

## How to get to it (user POV)

- Open the System tab (tab or header "Sys"), then "Save & Data" in the submenu, and use the four buttons under the text box.

## Driving it with gl.mjs

Preconditions:

- A save with progress. The recipe makes it the player's way: crank to $15, buy a dynamo, choose the Cobalt theme.

Run it with `node gl.mjs run recipes/save-and-transfer.mjs`. It passes on d34cc0a and writes `01-progress-saved` through `05-after-reload` PNGs, `export.txt`, and `summary.json`. Each step below is in the recipe. (observed on d34cc0a)

- **Save now.** Click `#btn-save-now`. `#autosave-indicator` reads "Saved ✓", `#event-toast` reads "Game saved to browser storage.", and `readSave()` has `plants[0] >= 1` and `uiTheme: 'cobalt'`.
- **Export.** Click `#btn-export-save`. `#save-code-box` holds a 3-part `GLS2.` code (5,274 characters for this save), and its decoded payload matches `readSave()`. Store it with `save('export.txt', code)`.
- **Bad import.** Fill the box with `GLS2.bad.sig` and click `#btn-import-save`. The toast reads "Invalid save code." and the dynamo count is unchanged. A payload edited under the old signature is rejected the same way.
- **Wipe arm timeout.** Click `#btn-wipe-save` once. It reads "Confirm Wipe?". Wait 4.4 s. It reads "Wipe Save" again and nothing was wiped.
- **Wipe.** Click `#btn-wipe-save` twice within 4 s. `hud().money` is `$0.00`, the tutorial card is back on step 1, the dynamo card reads `Active: 0`, and `readSave()` has all-zero `plants` and `uiTheme: 'classic'`.
- **Import.** Fill `#save-code-box` with the exported code and click `#btn-import-save`. The toast reads "Save imported successfully!", the dynamo reads `Active: 1` again, `body[data-theme]` is `cobalt`, and `readSave()` matches the export.
- **Reload.** `page.reload()`. The dynamo still reads `Active: 1`, the theme is still `cobalt`, and `#offline-modal` is not open because the gap was under 10 s.

## Gotchas

- Clipboard writes fail under `file://` in headless runs, so the export toast reads "Save code generated — copy it from the box." Read the code from the textarea. The recipe accepts either toast.
- The signature covers the payload. A hand-edited payload is rejected, by design.
- Import restores progress, but live values such as the HUD power and income restart from zero, so the HUD money and power after import differ from the pre-wipe numbers. Compare plant counts and saved fields, not readouts.
- A wipe also resets settings that live in the save: theme, render mode, reduced motion.
- The game also keeps a signed clock in storage (used for offline time). Wipe rewrites it; it is not part of the export code.
