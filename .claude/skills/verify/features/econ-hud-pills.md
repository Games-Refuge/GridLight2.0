# HUD event pills

Pills in the scene HUD flag time-limited states: Peak Pricing, a pending or active Valley Incident, and an active Challenge run. The incident and challenge pills are buttons that jump to the matching console section.

## Sub-features

- `peak-pill`: `#hud-peak-pill` gets class `active` while Peak Pricing runs. It reads `Peak Pricing ×7 · Ns` (`#hud-peak-mult`, `#hud-peak-sec`). The multiplier is ×10 with the Supercapacitor Surge perk. Duration is 30 s (40 s with that perk, +15 s with the Sovereign policy, +5 s with High-Gain Dish). Peak Pricing comes from catching a ball-lightning orb when the orb rolls "peak". The other outcome is a cash lump.
- `crisis-pill`: `#hud-crisis-pill` reads `⚡ <incident> · Ns`. Clicking it opens the Dispatch tab. See econ-crises.md.
- `challenge-pill`: `#hud-challenge-pill` gets class `show` with `🏆 <challenge name>` while a challenge run is active. Clicking it opens the System tab and scrolls to `#challenges-section`.

## How to get to it (user POV)

- Peak: click or hold on a glowing orb crossing the valley sky. Orbs come every 60–180 s, or 30–90 s with Storm Season. Lightning Rods catch them automatically.
- Incident: wait for one, or see econ-crises.md.
- Challenge: start a challenge run from the System tab.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_village`, then `[data-cheat="spawn_orb"]`. The cheat places the orb at 28% of the canvas width with a random height between 17% and 36%. Run with `--fast-clock` so it stays put.

- **Catch the orb.** Close the Test panel. Click `#scene-canvas` at x = 28% of its width and y = 17%, 22%, 27%, 32%, and 36% of its height (the hit radius is 42 px). On the first attempt `#hud-peak-pill` became visible with `Peak Pricing ×7 · 30s`, and `#tel-price` jumped from `$1.08/kWh` to `$7.57/kWh`. (observed on d34cc0a)
- **Peak or lump.** About half of catches give a cash lump instead, with a toast `Ball Lightning surge: +$X!`. Repeat `spawn_orb` until the pill shows. (from code, not run)
- **Crisis pill.** See econ-crises.md. (observed on d34cc0a)
- **Challenge pill.** Start a challenge in System. The pill reads `🏆 <name>`, and clicking it opens System. (from code, not run)

## Gotchas

- Missed canvas clicks crank the dynamo, which adds a little money. That does not affect the peak check.
- A ball's outcome is random (50/50) unless the cash lump would be under $5, in which case Peak Pricing is forced.
- The space-event pill (`#hud-space-event-pill`) belongs to space mode and is out of scope here.
