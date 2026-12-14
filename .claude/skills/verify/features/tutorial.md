# Onboarding tutorial

A four-step card guides a new player from a dark hamlet to a 50-person village. It hides the battery and telemetry gauges during steps 1 and 2, advances on its own as conditions are met, highlights the next control with a `tut-focus` class, and can be skipped.

## Sub-features

- `tut-steps` advances through 1 Hand Crank (earn $15), 2 First Generator (buy a Bicycle Dynamo), 3 Scale Output (Weighted Flywheel upgrade $60 or a Diesel Generator $100), and 4 Grow Settlement (50 people). The step only moves forward.
- `tut-gauges` hides `#battery-meter-group`, `#main-telemetry-strip`, and `#elec-telemetry-strip` during steps 1 and 2.
- `tut-focus` puts the `tut-focus` class on the control the step wants: `#crank-btn` on step 1, the dynamo card on step 2.
- `tut-skip` ends the tutorial from the Skip button and reveals every gauge.
- `tut-autocomplete` ends the tutorial once the settlement has reached Village size (`highestSize >= 1`) or a world is seeded. Reached by real growth from step 2 or later, it logs "Operator certification complete. Full utility telemetry online." and toasts "Tutorial complete! Water Wheel & Grid Tuning unlocked."

## How to get to it (user POV)

- Load the game with no save. The card shows at the top of the console under the dispatch log.
- Choose "Skip" on the card.

## Driving it with gl.mjs

Preconditions:

- Fresh save (every `gl.mjs` run starts with one).

- **Step 1.** On load, `hud().tutorialShown` is true, `tutorialStep` is "Step 1 of 4 · Hand Crank", `#tut-body` reads "Click or hold the valley or Crank Dynamo to earn $15.", `#tut-prog` reads "$0.00 / $15", the three gauge groups are hidden, and `#crank-btn` has `tut-focus`. (observed on d34cc0a)
- **Step 2.** Hold the crank (`page.mouse.down()` over `#crank-btn`) until `hud().money` is at least $15. The tag reads "Step 2 of 4 · First Generator", `#tut-prog` reads "Ready · $15", and the gauges are still hidden. (observed on d34cc0a)
- **Step 3.** Click `#plant-btn-dynamo`. The tag reads "Step 3 of 4 · Scale Output", `#tut-body` reads "Buy Weighted Flywheel ($60) or a Diesel Generator ($100).", and all three gauge groups become visible. One dynamo alone stays on step 3 (10 s observed). (observed on d34cc0a)
- **Step 4.** From a fresh save, hold the crank to $100 (about 11 s) and click `#plant-btn-diesel`. The tag reads "Step 4 of 4 · Grow Settlement" and `#tut-prog` reads "<pop> / 50 people". (observed on d34cc0a)
- **Skip.** Click `#tut-skip-btn`. `#tutorial-card` loses `show` and the gauges are visible at once. The skip is not written to storage right away: `readSave().tutorialDone` is still false immediately after, and true after the next 5 s autosave or `#btn-save-now`. After `page.reload()` the card stays hidden. (observed on d34cc0a)
- **Autocomplete through a preset.** On step 2, apply `[data-cheat="preset_village"]`. The card hides and `readSave().tutorialDone` is true, but the "Tutorial complete!" toast does not show, because the preset sets `tutorialDone` itself. (observed on d34cc0a)
- **Autocomplete through growth.** Grow to 50 people on step 4. Expect the toast "Tutorial complete! Water Wheel & Grid Tuning unlocked." and the card hiding. (from code, not run: it takes minutes of real play, and the `time_15m` cheat drops the population from 38 to 8 with one diesel instead of growing it)

## Gotchas

- The tag text `hud().tutorialStep` keeps its last value after the card hides. Use `tutorialShown` to tell whether the tutorial is active.
- Starting a challenge (see `system-challenges.md`) resets the world but leaves the tutorial done.
- Use `preset_village` only to prove that the card goes away. It cannot prove the growth toast.
