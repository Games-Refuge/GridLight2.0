# Available upgrades

The "Available Upgrades" list on the Dispatch tab offers one-time purchases that multiply output, price, crank yield, storage, or efficiency, or that add automation. The list shows only upgrades whose unlock condition is met and that are not yet owned. It sorts them cheapest first and shows at most 10. Banked Lab credit discounts each price automatically.

## Sub-features

- `upgrade-list` renders `.upgrade-card` buttons in `#upgrades-list`. `#upgrades-subcount` reads `N available` or `Showing 10 of N`. The whole `#upgrades-section` hides when nothing is available.
- `upgrade-buy` buys on click. A card is `disabled` while money is below the effective cost. A bought card disappears and its effect applies at once.
- `upgrade-lab-discount` shows a `-N% Lab` tag (`[data-role="disc"]`) and the discounted price. The discount is the smaller of the banked Lab credit and the max fraction (35% by default, 50% with the Orbital Research Link perk) of the base cost. Buying spends that Lab credit.
- `upgrade-badge`: the Dispatch tab badge `#upg-count-badge` counts affordable upgrades plus affordable R&D nodes. It shows `⚡` instead while a crisis is pending.

Upgrade families from the `UPGRADES` table (base costs):

| Family | Examples | Unlock |
| --- | --- | --- |
| Crank | Weighted Flywheel $60 (×2), Step-Up Gearbox $550 (×3), then Exciter Coupling and three more "+N% of 1s plant output" upgrades | Flywheel at 10 cranks or highest money $40. The rest chain and need Town, City, Metropolis, and Megacity Cluster. |
| Per-plant ×2 | `plant_<id>_<N>`, named from each plant's tier list | Own 10/25/50/100/150/200 of that plant |
| Tariff | Coin-Slot Meters $900 (×1.5) through Planetary Watt Standard | Village, City, Metropolis, Megacity Cluster, Continental City |
| Grid (all plants) | High-Voltage Feeders $16K (×1.5) and up | Town and 25 plants, and up |
| Efficiency | LED Streetlighting $2.4K (-25% power per person) and up | Village and up |
| Storage | Lead-Acid Battery Hall $8.5K (+90 s) and up | Town and up |
| Permanent (kept on prestige) | Storm Season, Long-Term Contracts, Lightning Rods, Autonomous Service Drones $18M, STATCOM Auto-VAR $28M, Grid Operator $52M, Planning Office $950M | Town to Megacity |
| Other | Synchronous Grid Inertia $14K, Grid-Forming Inverters $180K, Smart EV & Time-of-Use Grid $195K, Ultrasonic Condition Sensors $42K | Town or City |

## How to get to it (user POV)

- Dispatch tab, section "Available Upgrades", between the R&D tree and the plant list.
- The first card, Weighted Flywheel, appears on a fresh save after about 10 cranks or once money reaches $40.

## Driving it with gl.mjs

Preconditions:

- Fresh save with the tutorial skipped, or a Test panel preset (`preset_village` or `preset_megacity`) for the later families.

- **First upgrade appears.** Hold `#crank-btn` until money is at least $60. `#upgrades-subcount` reads `1 available`, the card reads `Weighted Flywheel · CRANK · Cranking makes ×2 energy per click · $60`, and `#upg-count-badge` shows `1`. (observed on d34cc0a)
- **Buy.** `page.locator('#upgrades-list .upgrade-card').first().click()`. Money drops by $60, `#crank-btn-yield` changes from `+1 kWh` to `+2 kWh`, and the list now offers Step-Up Gearbox at $550. `readSave().upgrades` is `{ crank_mult_1: true }`. (observed on d34cc0a)
- **Unaffordable.** While money is below the cost, the card is `disabled`. A Playwright `click()` then times out, so check `isDisabled()` first. (observed on d34cc0a)
- **Lab discount.** After `preset_village` (which grants $2K Lab), each card shows a `-35% Lab` tag and a reduced price, for example Weighted Flywheel at `$39.00` and Coin-Slot Meters at `$585.0`. (observed on d34cc0a)
- **Surfacing expensive upgrades.** After `preset_megacity`, `#upgrades-subcount` reads `Showing 10 of 28`. Clicking the first card 16 times brings Grid Operator into the top 10. Buying it spends Lab credit: `labValue` falls from 250M to about 231M. (observed on d34cc0a)

## Gotchas

- Only the 10 cheapest are shown. A player or bot must buy the cheap ones, or earn more money, before an expensive upgrade such as Grid Operator can be clicked.
- Lab credit is spent silently by the discount. If a test needs Lab for the R&D tree, buy the R&D nodes first.
- Presets do not buy earlier upgrades, so `preset_megacity` still offers Weighted Flywheel.
- Grid Operator and Planning Office act once a second while their System tab switches are on (`autoPlantEnabled` and `autoUpgradeEnabled`, both on in a fresh save). Grid Operator also reveals the Auto-Builder row in Grid Tuning (see econ-grid-tuning.md).
