# Ladder: colony perks

A permanent tech tree in the Ladder tab, bought with World Seeds earned from prestige. Each perk is a one-time purchase that survives every later prestige.

## Sub-features

- `perk-buy`: `#perk-card-<id> .perk-btn` shows the cost ("1 Seed", "2 Seeds"). It is disabled when seeds are short and reads "Owned ✓" once bought.
- `seeds-badge`: `#colony-seeds-badge` ("1 World Seed available").

| id | Name | Seeds | Effect |
| --- | --- | --- | --- |
| `perk_kit` | Pioneer Starter Kit | 1 | New worlds start with $250 and +30 s battery storage. Tops current cash up to $250 when bought. |
| `perk_growth` | High-Speed Charter | 1 | Population grows 2× faster |
| `perk_peak` | Supercapacitor Surge | 1 | Ball Lightning peak pricing ×7 → ×10, lasting 40 s |
| `perk_lab` | Orbital Research Link | 2 | Max Lab discount -50%, Lab credits persist on prestige |
| `perk_scale` | Modular Prefab Yards | 2 | Plant cost scaling ×1.15 → ×1.13 |
| `perk_stellar` | Kardashev Relay | 3 | All plants ×2 output |

## How to get to it (user POV)

- Seed at least one new world (see ladder-prestige.md) to earn seeds.
- Open the "Ladder" tab and click a perk's seed button under "Colony Perks Tech Tree".

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`. Test panel `[data-cheat="preset_ecumeno"]`, then two clicks on `#prestige-btn` (1 seed from Valley). Repeat from Archipelago for 3 seeds total. Say in the report that presets and prestige set the precondition.

- **No seeds.** On a fresh save, all six buttons are disabled and `#colony-seeds-badge` reads "0 World Seeds available". (observed on d34cc0a)
- **One seed.** After one prestige, the three 1-seed perks are enabled and the 2- and 3-seed perks are disabled. `#prestige-ready-badge` reads "+1". (observed on d34cc0a)
- **Buy Starter Kit.** Click `#perk-card-perk_kit .perk-btn`. Money goes $0.00 → $250.0, the badge reads "0 World Seeds available", and the button reads "Owned ✓". (observed on d34cc0a)
- **Buy a 2-seed perk.** With 3 seeds, click `#perk-card-perk_lab .perk-btn`. The badge reads "1 World Seed available" and the button reads "Owned ✓". (observed on d34cc0a)
- **Persist.** The game saves on purchase. `readSave().perks` contains the id, and after `page.reload()` the button still reads "Owned ✓". (from code, not run; the reload step of the probe was not reached)

## Gotchas

- Seeds are total earned minus the cost of owned perks. Nothing refunds a perk.
- Buying `perk_kit` mid-world raises cash to $250 only when it is below $250.
