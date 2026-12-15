# Swarm combat and sectors

The Swarm tab is a tug-of-war against a rival drone swarm. The player engages the current sector, and the frontline bar moves toward 100% while "Your Swarm" TW beats 102% of "Rival Swarm" TW, or toward 0% while it does not. At 100% the sector is liberated: Sectors Won goes up by one, all output rises by 15% per sector won, and the player gets a cash and Lab reward. The next sector's rival is 2.35 times stronger. Sectors won unlock the Kardashev wonders (see [space-wonders.md](space-wonders.md)).

## Sub-features

- `swarm-engage` starts a battle with `#btn-swarm-engage`. The same button reads "Retreat to Orbit" during a battle and ends it.
- `swarm-tug` is the frontline bar `#swarm-tug-fill` with `#swarm-prog-pct`, `#swarm-player-tw` vs `#swarm-rival-tw`, and the status label `#swarm-status-lbl`.
- `swarm-drones` buys a drone wing with `#btn-build-drones`.
- `bastion-surge` fires `#btn-bastion-pulse` ("⚡ Bastion Surge"), which spends stored Orbital Bastion TWh for a 10 s TW boost.
- `diplomacy` has three buttons under "Galactic Diplomacy & Covert Ops": `#btn-diplo-treaty` (Export Treaty), `#btn-diplo-sabotage` (Jam Relays), and `#btn-diplo-envoy` (Tech Envoy).
- `sectors-won` shows the count in `#swarm-sector-tag` ("Sector N · Won: M") and in the space telemetry `#space-tel-sectors` ("M (+15·M%)").
- `swarm-badge` is the `#space-swarm-badge` on the Swarm tab. It shows the battle % during a fight, or "Win!" when the player has at least 10 drones, is at 104% of rival TW or more, and has no cooldown.

## How to get to it (user POV)

- Once a second world is seeded (`worldsSeeded >= 1`), open the Sector Map (see [views-and-renderers.md](views-and-renderers.md)) and click the "Swarm" tab.
- Click the fleet or frontline node on the Sector Map. The game selects the `swarm` node and switches to the Swarm tab.

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial (`#tut-skip-btn`), then click `#btn-cheat-toggle`, `[data-cheat="preset_space"]`, and `#cheat-close-btn`. On d34cc0a the preset gives $250K, $25K Lab, 60 drones, Relay Array Lv 1, Battery Bastion Lv 1, and about 50 TWh in the Bastion. The view is the Sector Map, with `hud().bodyClass` containing `space-mode`.
- Open `.tab-btn[data-tab="space-swarm"]`.

Steps:

- **Baseline (observed on d34cc0a).** Right after the preset, `#swarm-player-tw` reads "13.0 TW", `#swarm-rival-tw` reads "22.0 TW", `#swarm-sector-tag` reads "Sector 1 · Won: 0", `#btn-swarm-engage` reads "Engage Sector 1", `#btn-build-drones` reads "$1K", and `#swarm-formula-sub` reads "Sustained Relay 6.3 TW × Fleet ×2.08 × Shields ×1.00".
- **Lose a battle (observed on d34cc0a).** Click `#btn-swarm-engage` while you are under-powered. The button changes to "Retreat to Orbit" and the status label to "Taking Heavy Laser Fire!". The progress falls about 3.5%/s and reaches 0% in about 14 s. The battle then ends: the progress resets to 50%, drones fall from 60 to 52, the Bastion drains from 50 to 26 TWh, and the button counts down from "Regrouping (15s)" to "Engage Sector 1".
- **Win sectors 1-3 (observed on d34cc0a, about 125 s real time, no time cheats).** Run this loop every 1.5 s:
  1. Click `#btn-sector-doctrine-jump`, then `[data-doctrine="doc_armada"]` in Policy. This is a one-time step, done before the loop.
  2. In the Sector tab, click `[data-relay-pct="90"]`. This is also a one-time step.
  3. In the Sector tab, buy each enabled station button `#station-card-st_defense|st_relay|st_shipyard|st_battery [data-role="btn"]`.
  4. In the Swarm tab, click `#btn-build-drones` while it is enabled.
  5. When the engage button text starts with "Engage", the button is enabled, and player TW is at least 1.04 times rival TW, click `#btn-swarm-engage`.
  6. During a battle, click `#btn-bastion-pulse` if it is enabled. At any time, click `#btn-diplo-sabotage` and `#btn-diplo-envoy` if they are enabled.

  The first engage came at 38.0 vs 22.0 TW, and sector 1 was won about 8 s later. Sector 2 (51.7 TW) was won at 34 s. Sector 3 (121.5 TW, 85.0 TW after 2 jams) was won at 124 s. Sector 4 (285.5 TW, 199.9 TW after debuffs) stalled at about 120 TW for the rest of the 300 s run, because cash stayed under $60K.
- **Win sectors 1-4 fast (observed on d34cc0a).** Run the same loop, and also apply the `time_15m` cheat every 10 iterations while no battle is active. Sectors 1-4 were won by 68 s and sector 5 by 125 s.
- **Read the result (observed on d34cc0a).** `readSave().space.sectorsWon` and `#space-tel-sectors` ("1 (+15%)") go up on each win. A toast reads "Swarm Victory! Sector 1 liberated (+15% output)!".
- **Proof.** Take a screenshot at each `sectorsWon` change and save the timeline JSON. `errors.json` was `[]` in every run.

## Gotchas

- These numbers come from the code (`updateSpaceStep`, `calcSpaceTelemetry`):
  - **Rival TW.** `22 × 2.35^(tier−1)`: 22.0, 51.7, 121.5, 285.5, then 671.0. Jam Relays cut 15% per stack (2 stacks at most) and Envoy cuts 10%, for at most 35% in total.
  - **Player TW.** `sustainedRelayTW × droneMult × shieldMult`, plus 55%×(1+0.18×Battery lv) of sustained TW while a Surge is live, plus 15% of sustained TW during a battle while the Bastion holds more than 0.2 TWh.
  - **Drones.** `droneMult = 1 + 0.14·√drones`. It is 0.25 with no drones.
  - **Shields.** `shieldMult = (1 + 0.22·Defense lv)` × 1.30 with Armada or × 1.12 with Aegis.
  - **Sustained TW.** This is a 10 s moving average of the swarm share of the Relay bus, so a relay split change takes about 10 s to show.
- Progress changes by `clamp(9·(P − 1.02R)/R, −8, +9.5)` %/s. A win takes at least about 5.3 s.
- **What a battle costs:**
  - Drones are lost at `0.35%/s × 0.82^Defense lv`.
  - The Bastion drains 1.2% of its maximum per second.
  - Losing (progress reaches 0% or fewer than 2 drones remain) floors drones to `×(1 − 0.08·0.82^Defense lv)` and starts a 15 s cooldown.
  - A manual Retreat has a 12 s cooldown and no extra drone loss.
  - A win has a 15 s cooldown and resets the jam stacks.
- Engaging needs at least 10 drones. Below that the button reads "Need 10+ Drones" and is disabled. Engaging also ends an active Export Treaty.
- A drone wing costs `1000 × 1.22^wingsBought` and adds `25 + 10·Shipyard lv` drones. Cost grows fast: the 17th wing was $24.09K. Clicks within 45 ms are ignored.
- Bastion Surge needs at least 12 TWh. It burns `max(12, 35%)` of the stored TWh, lasts 10 s, and has a 22 s cooldown. Jam Relays needs 18 TWh and has a 24 s cooldown. Envoy works once per sector, has a 25 s cooldown, and costs `max($1.5K, rate×90)` in cash.
- A win pays `max($2.5K, rate×165×(1+0.2·won))` in cash and `max($200, rate×42)` in Lab. `rate` is the honest income per second, which is small after `preset_space`.
- Do not parse "TW" with a K/M/B/T money parser, because the "T" scales both sides. Compare the plain numbers.
- `#space-swarm-badge` is hidden unless it has the class `show`. `offsetWidth` is 0 even when its text says "Go".
