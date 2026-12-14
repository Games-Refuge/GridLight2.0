# Grid tuning panel

"Grid Tuning" on the Dispatch tab is a collapsible panel of segmented switches and one slider that set how the valley grid runs. Rows appear one by one as the settlement grows. Every choice is stored in the save and survives a reload.

## Sub-features

| Sub-feature | Control | Options and effect (from button titles and code) | Row shows when |
| --- | --- | --- | --- |
| `voltage-trim` | `[data-volt="eco"\|"nom"\|"over"]` in `#tune-voltage-row` | 90% Eco: -10% power draw per person. 100% Nominal. 110% Overdrive: +12% steady plant output, 75% battery charge efficiency. A change starts a 1.5 s cooldown that disables the other two buttons. | Village reached, or 1 plant owned |
| `capacitor-bank` | `[data-cap="0".."4"]` in `#tune-cap-row` | Each stage adds 0.05 PF compensation and cuts I²R loss. `#tune-cap-sub` reads `<PF> PF · -<loss>% I²R`. With STATCOM Auto-VAR a click only shows a toast, and the sub reads `STATCOM Auto · 1.00 PF`. With the Superconducting Ring online it reads `Cryo Ring · 1.00 PF`. | Town reached |
| `battery-mode` | `[data-bat="backup"\|"prep"\|"arb"]` in `#tune-battery-row` | Backup: discharge only to prevent brownouts. Prep: reserve a 10% daytime margin to top off before sunset, which also lowers the growth ceiling from 97% to 90% of supply. Arbitrage: dump reserves during Peak Pricing or the dusk peak. | Battery capacity above 2 s |
| `surplus-routing` | `#lab-slider` (range 0–100, step 10) in `#tune-lab-row` | Routes that share of exported overflow to Lab credit instead of cash. `#tune-lab-sub` reads `100% cash export` or `N% Lab (max -35% upg)`. `#lab-bank-readout` in the section head shows `Lab Credit: $X` once Lab is at least $0.50. | Village, 5 plants, the Orbital Research Link perk, any Lab credit, or a slider above 0 |
| `export-market` | `[data-exp="fixed"\|"spot"]` in `#tune-export-row` | Fixed: 25% of tariff on overflow. Spot: 60% at night falling to 15% at full sun. `#tune-export-sub` reads `Live spot: N% tariff`. | Town reached |
| `maint-crew` | `[data-maint="lean"\|"std"\|"prev"]` in `#tune-maint-row` | See econ-maintenance.md. | Village, or 2 plants owned |
| `auto-builder` | `[data-op="value"\|"steady"\|"reserve50"]` in `#tune-operator-row` | Grid Operator policy: best kW per $, steady 24/7 plants only, or spend at most half the bank. | Grid Operator upgrade owned |
| `collapse` | `#btn-toggle-tuning` | Hides or shows `#tuning-panel-body`. The chevron (`#tuning-chevron`) flips and `aria-expanded` toggles. The state is not saved. | Any row visible |

The active button in each group has class `active`. Some get class `eco` too (green), for example Eco voltage or Preventive crew.

## How to get to it (user POV)

- Dispatch tab, top of the console body. The panel is hidden until its first row unlocks. On a fresh save that row is Voltage Trim, after the first plant is bought.

## Driving it with gl.mjs

Preconditions:

- Voltage only: a fresh save, tutorial skipped, one Bicycle Dynamo bought.
- Village rows: Test panel `preset_village`. Town rows (capacitor, export): `preset_megacity`. Auto-Builder: `preset_megacity`, then buy Grid Operator (see econ-upgrades.md).
- Run with `--fast-clock` and `advance()` to step time after each click.

- **Voltage appears.** On a fresh save, buy the first dynamo. `#grid-tuning-section` and `#tune-voltage-row` become visible. The other rows stay hidden. (observed on d34cc0a)
- **Village rows.** After `preset_village`, the voltage, battery, surplus routing, and maintenance rows are visible. The capacitor, export, and Auto-Builder rows are hidden. (observed on d34cc0a)
- **Eco voltage.** Click `[data-volt="eco"]`. `#tune-voltage-sub` reads `-10% draw/person` and `[data-volt="over"]` is disabled. After 2 s it is enabled again. (observed on d34cc0a)
- **Lab slider.** `page.locator('#lab-slider').fill('50')`. `#tune-lab-sub` reads `50% Lab (max -35% upg)` and `#lab-bank-readout` reads `Lab Credit: $2.00K`. (observed on d34cc0a)
- **Collapse.** Click `#btn-toggle-tuning`. `#tuning-panel-body` is hidden and `aria-expanded` is `false`. A second click restores it. (observed on d34cc0a)
- **Capacitor stages.** At Megacity with 0 stages, `#tune-cap-sub` reads `0.83 PF · -12.2% I²R`. Click `[data-cap="4"]` and it reads `0.97 PF · -2.1% I²R`. Click `[data-cap="2"]` and it reads `0.93 PF · -4.0% I²R`. `#tel-pf` follows. (observed on d34cc0a)
- **Battery mode.** Click `[data-bat="arb"]`: the sub reads `Dump on Peak ×7 & Dusk`. Click `[data-bat="prep"]`: `10% daytime recharge`. (observed on d34cc0a)
- **Spot export.** Click `[data-exp="spot"]` at 16% sunlight. The sub reads `Live spot: 53% tariff`. (observed on d34cc0a)
- **Auto-Builder.** After buying Grid Operator, `#tune-operator-row` shows `Best kW/$ value`. `[data-op="steady"]` gives `Steady 24/7 plants only` and `[data-op="reserve50"]` gives `Saves 50% of bank`. (observed on d34cc0a)
- **Persist.** System tab, `#btn-save-now`. The decoded save shows `voltageMode: "eco"`, `labSplit: 50`, `maintMode: "lean"`, `capStages: 2`, `batteryMode: "prep"`, `exportMode: "spot"`, and `autoPlantPolicy: "reserve50"`. After `page.reload()`, `[data-volt="eco"]` has class `active` and `#lab-slider` reads `50`. (observed on d34cc0a)

## Gotchas

- Clicking the already-active button does nothing and logs nothing.
- Only voltage has a cooldown. The other switches apply at once.
- The slider updates state on `input` and logs on `change`. `locator.fill()` fires both.
- Prep battery mode lowers the population ceiling. A bot that leaves it on grows slower.
- The collapse state lives in memory only and resets on reload.
