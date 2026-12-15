# Sister worlds and colonies

Each finished world becomes a Sister World Ecumenopolis that beams terawatts into the Laser Relay Bus. The Planets tab lists the active frontier world and every sister world. Each sister world card has Grid Trim (Eco/Nom/Over), Relay Uplink (30/60/90%), a 30 s phase-tune, and a zoom button. When the player zooms into a sister world, the scene shows its valley and the gauges panel `#sister-gauges-wrap` offers the same controls plus a planet switcher.

## Sub-features

- `planets-directory` is `#planets-tab-switcher`, with pills "World #N" and "★ World #M Active".
- `frontier-card` is `#space-frontier-card`, with `#btn-zoom-frontier` ("Zoom to Active Valley") and `#btn-space-open-system`.
- `colony-cards` are `#colony-card-<idx>`. Each has `[data-col-trim="eco|nom|over"]`, `[data-col-rel="30|60|90"]`, `[data-role="zoom-btn"]` ("🔍 Zoom In & Fine-Tune"), and `[data-role="tune-btn"]` ("⚡ Tune +15%").
- `tune-all` is `#btn-tune-all-colonies` ("⚡ Tune All (N)", then "All Tuned ✓").
- `sister-inspect` is `body.sister-inspect-mode`. It shows `#sister-gauges-wrap`, with `#sister-planet-switcher`, `#sister-insp-title`, `#sister-insp-beam-pill` ("beamed / total TW"), `#sister-insp-cond-val`, `[data-sis-trim]`, and `[data-sis-rel]`.
- `phase-tune` is `#btn-sister-phase-tune` ("⚡ Phase-Tune (+15% · 30s)").
- `return-frontier` is `#btn-sister-return-frontier` ("← Active"). The HUD button `#btn-view-frontier` ("★ W#N") does the same; see [views-and-renderers.md](views-and-renderers.md).

## How to get to it (user POV)

- In the Sector Map, open the "Planets" tab.
- Click a sister world on the Sector Map once to select it, or click it again (or double-click) to zoom in.

## Driving it with gl.mjs

Preconditions:

- Apply `preset_space`, which gives one sister world. For two sister worlds, also click `[data-cheat="space_world"]` ("+1 Sister World"). The HUD then reads "Empire · 3 Worlds". Open `.tab-btn[data-tab="space-planets"]`.

Steps:

- **Directory (observed on d34cc0a).** `#space-colonies-count` reads "2 Sister Worlds". `#colony-card-0` shows "World #1 · Temperate Valley" with 10.7 TW beamed of 17.9 TW. `#colony-card-1` shows "World #2 · Tidal Archipelago" with 19.5 of 32.6 TW. `#planets-lab-bonus-tag` reads "+16% Sister Lab (max +45%)".
- **Trim and uplink (observed on d34cc0a).** Click `#colony-card-0 [data-col-trim="over"]` and then `[data-col-rel="90"]`. `[data-role="trim-sub"]` reads "128% Over · 78% floor", `[data-role="rel-sub"]` reads "90% Beam · +0% Lab", and the beam rises from 10.7 to 20.6 TW.
- **Zoom in (observed on d34cc0a).** Click `#colony-card-1 [data-role="zoom-btn"]`. `hud().bodyClass` contains `sister-inspect-mode`. `hud().citySize` reads "World #2 · Ecumenopolis" and `hud().pop` reads "500B people". `#sister-insp-title` reads "World #2 · Tidal Archipelago", `#btn-view-planet` reads "W#2 Valley", and `#btn-view-frontier` reads "★ W#3".
- **Phase-tune (observed on d34cc0a).** Click `#btn-sister-phase-tune`. It becomes disabled with the text "⚡ Tuned +15% (30s)". The beam pill goes from 19.4/32.4 to 22.5/37.5 TW, and the condition reads 100%.
- **Switch world (observed on d34cc0a).** Click the `#sister-planet-switcher button` that has the text "World #1". The title changes to "World #1 · Temperate Valley". `[data-sis-trim="eco"]` and `[data-sis-rel="30"]` then show "85% Eco · 99% floor" and "30% Beam (4.5 TW) · +18% Lab".
- **Tune All (observed on d34cc0a).** On the Planets tab, click `#btn-tune-all-colonies`. Every card tune button reads "⚡ Tuned (30s)", and the button reads "All Tuned ✓" and is disabled.
- **Return (observed on d34cc0a).** Click `#btn-sister-return-frontier`. `sister-inspect-mode` and `space-mode` both clear, so you are in the frontier valley.

## Gotchas

- After returning to the frontier valley, the space-only tabs (Sector, Swarm, Planets) are hidden by `.tab-btn.space-only { display: none }`. Clicking `.tab-btn[data-tab="space-planets"]` there times out. Open the Sector Map first.
- Tune sets the condition to 100% and gives +15% TW for 30 s, then waits a 45 s cooldown. Tune All skips worlds still on cooldown. A world tuned by Tune All shows the per-world phase-tune button as disabled.
- A sister world's base TW is `18 × 1.65^idx × biome` (crater ×1.25, mesa ×1.15, archipelago ×1.10). The condition drifts toward a floor. With Matrioshka built, the condition stays at 100%.
- `readSave()` lags the UI by up to the 5 s autosave. Wait, or use System "Save Now", before you assert on `space.colonies`.
- The sister-inspect HUD clock and money belong to that world's view (the clock read 18:34 there).
