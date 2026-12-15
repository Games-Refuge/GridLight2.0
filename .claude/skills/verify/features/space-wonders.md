# Kardashev wonders

The four permanent megastructures under "Kardashev Stellar Wonders" in the Sector tab. Each needs a number of liberated sectors plus a cash cost and a Utility Lab R&D cost. The fourth, Matrioshka Stellar Brain, also needs the other three. Building it triggers the Type-III Ascension victory (see [space-victory.md](space-victory.md)).

## Sub-features

- `wonder-cards` are `#wonder-card-kw_starlifter`, `#wonder-card-kw_wormhole`, `#wonder-card-kw_penrose`, and `#wonder-card-kw_matrioshka`. Each card has a status tag `[data-role="tag"]`, a description `[data-role="desc"]`, and a buy button `[data-role="btn"]`.
- `wonder-count` is `#space-wonders-sub`: "N / 4 Tier-III", then "Type-III Ascended ✦".

| Wonder | Sectors | Cash | Lab | Effect (from `KARDASHEV_WONDERS`) |
| --- | --- | --- | --- | --- |
| Starlifter Corona Forge | 1 | $2.5M | $250K | Sister Worlds +35% TW, +3.0/s drones |
| Einstein-Rosen Relay Gate | 2 | $150M | $15M | Relay Eff +40% (cap 4.5×), Downlink ×1.35 |
| Penrose Singularity Tap | 3 | $12B | $1.2B | +250 TWh Bastion, Swarm ×1.55, Plants ×1.6 |
| Matrioshka Stellar Brain | 4, plus the other 3 built | $1T | $100B | Output ×2.5, Lab ×2, 100% colony condition |

## How to get to it (user POV)

- In the Sector tab, scroll to "Kardashev Stellar Wonders" and click a wonder's price button.

## Driving it with gl.mjs

Preconditions:

- Apply `preset_space`. To make every wonder affordable, click `[data-cheat="wonders_ready"]` ("🌌 Wonders Ready"). It sets 4 sectors won, $2.00T cash, and $200B Lab. Say so in the report.

Steps:

- **Locked (observed on d34cc0a).** After `preset_space` alone, each tag reads "Win N Sector(s)" and each button reads "Locked" and is disabled.
- **Ready (observed on d34cc0a).** After `wonders_ready`, the tags read "✓ $250K Lab", "✓ $15M Lab", and "✓ $1.2B Lab". The buttons read "$2.5M", "$150M", and "$12B". Matrioshka reads "Need 3 Wonders" and "Locked".
- **Buy in order (observed on d34cc0a).** Click `#wonder-card-kw_starlifter [data-role="btn"]`, then wormhole, then penrose. Each tag turns "Online ✓", each button turns "Built ✓" and is disabled, and `#space-wonders-sub` counts 1/4, 2/4, 3/4. Matrioshka then unlocks with "✓ $100B Lab" and a "$1T" button. Click it. Lab dropped from $198.8B to $98.8B, and the victory modal opened.
- **Persist (observed on d34cc0a).** After `page.reload()`, `#space-wonders-sub` still reads "Type-III Ascended ✦".

## Gotchas

- The buy button is enabled only when the sector count is met (and, for Matrioshka, the other three are built), money is at least the cash cost, and `labValue` is at least the Lab cost. Both costs are deducted.
- Lab credit (`labValue`) comes from:
  - The Surplus Routing slider `#lab-slider` in Dispatch → Grid Tuning (see [econ-grid-tuning.md](econ-grid-tuning.md)), which diverts overflow energy to the Lab.
  - Sister world uplink (30% gives +18% Lab, 60% gives +8%).
  - Sector wins (`max($200, rate×42)`).
  - Tech Envoy.
  - Flare and Derelict event option A.
  - The `lab_boost` cheat (+max($25K, 25% of cash)).
- A greedy bot that spends every dollar on drones and stations never banks the $2.5M for Starlifter. In a 300 s run that won 5 sectors, cash peaked near $1.3M and Lab reached $351K. Reserve cash, or grow the frontier economy, before you expect a wonder buy.
- `#space-event-badge` counts affordable wonders together with affordable stations.
