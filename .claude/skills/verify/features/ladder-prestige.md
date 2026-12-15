# Ladder: seed a new world (prestige)

The prestige loop. When the settlement reaches Ecumenopolis (500B people), the "Seed a New World" button in the Ladder tab launches a Colony Ark. The current world is wiped and a fresh Hamlet starts on the chosen biome. The player keeps World Seeds, perks, medals, the space empire, and a permanent +100% output per world seeded. Launching takes two clicks: one to arm, one to confirm.

## Sub-features

- `biome-pick`: `#biome-card-valley|archipelago|mesa|crater` chooses the next world. `.selected` marks the choice, and a completed biome's name gets a "✓".
- `prestige-arm`: the first click on `#prestige-btn` changes its text to "Confirm: Launch Ark to <Biome> (+N Seed)?" for 4.5 s.
- `prestige-confirm`: a second click inside that window seeds the new world.
- `prestige-stats`: `#prestige-worlds-stat` ("Worlds seeded: 1 (+100% output · 1 total Seeds)") and `#biome-current-tag` ("Sun-Locked Mesa (+2 Seeds)", the seeds this world pays when left).
- `ladder-badge`: `#prestige-ready-badge` on the Ladder tab reads "Ark" when ready, or "+N" when seeds can buy a perk.

| Biome | Seeds paid when you leave it | Buff | Challenge |
| --- | --- | --- | --- |
| Temperate Valley | 1 | Balanced baseline | 300 s day |
| Tidal Archipelago | 2 | Water & Hydro ×2.2, Wind ×1.6 | -35% Solar, 210 s day |
| Sun-Locked Mesa | 2 | Solar & Orbital ×2.4, +20% Export | -50% Water/Hydro, +18% night load |
| Volcanic Crater | 3 | Geo, Nuclear & Fusion ×2.2, +50% Lab | +25% citizen draw, +20% wear |

## How to get to it (user POV)

- Reach Ecumenopolis (500B people, `highestSize` 10). Until then the button is disabled and reads "Requires Ecumenopolis (500B people)".
- Open the "Ladder" tab. It appears only in planet view; from the Sector Map, click `#btn-view-planet` first.
- Optionally click a biome card, then click "Seed <Biome> (+N Seed & +100% Output)" and click again on "Confirm: …".

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`, then Test panel `[data-cheat="preset_ecumeno"]` (540B pop, $50T), then `#cheat-close-btn`. Say in the report that a preset set the precondition.

- **Not ready.** On a fresh save, `#prestige-btn` is disabled with "Requires Ecumenopolis (500B people)". `#prestige-worlds-stat` reads "Worlds seeded: 0 (+0% output · 0 total Seeds)". The default destination is Tidal Archipelago (`#biome-card-archipelago.selected`). (observed on d34cc0a)
- **Ready.** After `preset_ecumeno`, `#prestige-ready-badge` reads "Ark" and the button reads "Seed Tidal Archipelago (+1 Seed & +100% Output)" (enabled). (observed on d34cc0a)
- **Pick biome.** Click `#biome-card-mesa`. It gets `.selected`, and the button reads "Seed Sun-Locked Mesa (+1 Seed & +100% Output)". (observed on d34cc0a) A biome click also disarms a pending confirm. (from code, not run)
- **Arm.** Click `#prestige-btn`. The text reads "Confirm: Launch Ark to Sun-Locked Mesa (+1 Seed)?". After 5 s with no second click it reverts to "Seed …". (observed on d34cc0a)
- **Confirm.** Click once to arm and again within 4.5 s. `hud()` reads money "$0.00", pop "8 people", citySize "Hamlet", and status "Brownout · 100%". The toast says "World #2 (Sun-Locked Mesa)! +1 Seed & +100% output." (observed on d34cc0a for the HUD; the toast text is from code)
- **What reset (save after).** `worldsSeeded` 0→1, `earnedSeeds` 0→1, `worldBiome` "mesa", `biomesCompleted` `{"valley":true}`. `money` 0, `highestSize` 0, all `plants` 0, `upgrades` `[]`, `labValue` 0, `policies` `{}`, `govRegime` "welfare", `stockShares` `[0,0,0,0]`, `tutorialDone` true, `space.colonies.length` 1, `space.viewMode` "planet". Medals went from 8 to 9 (Colony Ark awarded). (observed on d34cc0a)
- **Second world.** Run `preset_ecumeno` again from an Archipelago world and confirm with `#biome-card-crater` selected. `worldsSeeded` is 2, `earnedSeeds` 3 (+2 for Archipelago), and colonies 2. The biome names read "Temperate Valley ✓", "Tidal Archipelago ✓". `#prestige-worlds-stat` reads "Worlds seeded: 2 (+200% output · 3 total Seeds)". (observed on d34cc0a)
- **Proof.** Probe steps: `scratchpad/agent-pml/ladder.mjs` and `ladder2.mjs`. Screenshots `02-ladder-ecumeno`, `03-prestige-armed`, `04-after-prestige`.

## Gotchas

- Kept across prestige: World Seeds, perks, medals, won challenges, theme, render mode, contract and incident counts, the space empire (colonies plus the finished world, stations, drones, doctrine, treaty), lifetime totals, and automation toggles. Also kept: the upgrades flagged Permanent: Storm Season, Long-Term Contracts, Lightning Rods, Autonomous Service Drones, STATCOM Auto-VAR, Grid Operator, Planning Office. Lab credits persist only with the Orbital Research Link perk. Starter Kit gives $250.
- Everything else resets, including cash and stock positions, with no payout.
- The seed count on the button is what the world you are leaving pays. The pill on each biome card is what that biome will pay when you later leave it.
- After the Ark the destination stays selected, so the next prestige aims at the same biome unless you change it.
- Total seeds are capped at `min(worlds × 3, max(worlds, earned))`.
- The Ladder tab is `planet-only`. After `preset_space` the visible tabs are space-sector, space-swarm, policy, market, space-planets. Click `#btn-view-planet` to get Ladder back. (observed on d34cc0a)
- `preset_ecumeno` makes every ladder row read "Reached 0s". That is a preset artifact.
- The tutorial card can still report "Step 1 of 4" in `hud().tutorialStep` after the Ark, but `tutorialShown` is false and the save has `tutorialDone: true`.
