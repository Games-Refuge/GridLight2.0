# Skyline megaprojects

"Skyline Mega-Projects" are expensive one-time builds that give a large valley-wide bonus in return for a constant power draw. Once built, each can be paused to free its load and re-energized later. Both actions share a 15 s cooldown.

## Sub-features

- `mega-list` renders cards `#mega-card-<id>`, each with a `[data-role="btn"]` button. A card two or more sizes ahead stays hidden. A card one size ahead shows with class `locked`, a tag naming the needed size, and `Unlocks at <size> (<pop>) · <desc>`.
- `mega-build`: the button shows the cost and is disabled while money is short. Building deducts the cost, puts the project online, adds class `built`, sets the tag to its draw, and shows a toast `<name> built on the valley skyline!`.
- `mega-toggle`: clicking a built project's button pauses it (tag `Paused`, 0 W draw) or re-energizes it. The button reads `Online ✓`, `Paused`, or `Wait Ns` during the 15 s cooldown. Pausing is refused while a contract or incident is active.
- `mega-load` shows the total draw of online projects in `#megaprojects-load-tag` (`Draw: X` or `0 W draw`).

| Project | Unlock | Cost | Draw | Effect |
| --- | --- | --- | --- | --- |
| `mega_rail` Valley Electric Rail | Town | $18K | 25 kW | +15% civic demand pull, +10% tariff |
| `mega_foundry` Arc Furnace Foundry | Metro Area | $2.2M | 3.5 MW | All plant costs -12% |
| `mega_cryo` Superconducting Ring | Megacity | $480M | 90 MW | Zero I²R loss at any PF, +600 s storage |
| `mega_elevator` Orbital Space Elevator | Megalopolis | $110B | 3.2 GW | Orbital and Dyson ×2, all plants +25% |

## How to get to it (user POV)

- Dispatch tab, below the Regional Intertie Map. The section shows once the settlement has reached Town or any project is built.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_megacity` ($2B cash, Megacity). Run with `--fast-clock`.

- **List.** Rail, Foundry, and Superconducting Ring are visible and enabled. The Orbital Space Elevator card is hidden, because Megalopolis is two sizes ahead. `#megaprojects-load-tag` reads `0 W draw`. (observed on d34cc0a)
- **Build.** Click `#mega-card-mega_cryo [data-role="btn"]`. Money drops from $2.02B to $1.54B. The card gets class `built`, the tag reads `90 MW`, the button reads `Wait 15s`, the load tag reads `Draw: 90 MW`, and `#tune-cap-sub` reads `Cryo Ring · 1.00 PF`. After 16 s the button reads `Online ✓`. (observed on d34cc0a)
- **Pause.** Click it again. The tag reads `PAUSED`, the button `Wait 15s`, and the load tag `0 W draw`. `#tune-cap-sub` falls back to `0.93 PF · -4.0% I²R`. The save has `megaBuilt.mega_cryo: true` and `megaOnline.mega_cryo: false`. (observed on d34cc0a)
- **Refused pause.** Click an online project during an active contract. The toast reads `Cannot pause Mega-Project load during an active Contract or Incident.` (from code, not run)

## Gotchas

- A project's draw is a fixed load. It counts against supply before citizens do, so building one lowers the population ceiling until more generation is added.
- Cooldown also starts right after building, so the first toggle is available 15 s later.
- Cost can be reduced by bonuses (`getMegaCost`). Read the button text rather than the table.
