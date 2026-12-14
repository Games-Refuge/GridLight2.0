# R&D Lab tech tree

The "R&D Lab Tech Tree" spends Lab credit on permanent per-world research. It has three branches of three tiers each. Each node needs the tier below it. Tier 3 nodes are Keystones, and a world may own only one, so buying one seals the other two. Lab credit comes from surplus routing, contracts, some incident responses, and presets.

## Sub-features

- `rd-bank` shows banked Lab credit in `#rd-bank-tag` as `$X Lab`.
- `rd-progress` shows owned nodes in `#rd-nodes-count` as `N / 7` (six non-keystone nodes plus one keystone). `#rd-keystone-status` reads `Keystone Specialization: Open (1 per planet)` or `Keystone: <name> ✓`.
- `rd-buy` buys a node by clicking `#rd-node-<id>`. A node button is disabled unless it can be bought. Its cost line (`[data-role="cost"]`) reads `$X Lab`, `T<n> req · $X` (the tier below is missing), `Owned ✓`, or `Sealed` (another keystone is owned). Owned nodes get class `owned` and sealed ones `locked-out`.
- `rd-collapse`: `#btn-toggle-rd` hides `#rd-tree-body` and flips `#rd-chevron`. Not saved.

| Branch | Tier 1 ($800) | Tier 2 ($35K) | Tier 3 keystone ($2.5M) |
| --- | --- | --- | --- |
| Grid Physics | `rd_phys_1` Phase Lock: +15% all plant output, +0.03 base PF | `rd_phys_2` Supercritical: Diesel, Geo, Nuclear, and Fusion +25%, -20% wear | `rd_phys_3` ⚡ Zero-Point Key: all valley plants ×1.45, +180 s storage |
| Civic Finance | `rd_econ_1` Smart Meters: +12% retail tariff, +15% demand pull | `rd_econ_2` Clearinghouse: +35% stock seat, +25% dividends and contracts | `rd_econ_3` 🏛️ Sovereign Key: +1 policy slot, 0.75% stock fee, +20% export |
| Photonics | `rd_astro_1` High-Gain Dish: +30% Lab rate, +5 s Peak Pricing | `rd_astro_2` Maser Optics: Orbital and Dyson +30%, relay and bastion bonuses | `rd_astro_3` 🛰️ Dyson Array Key: relay, swarm, and Orbital/Dyson bonuses |

## How to get to it (user POV)

- Dispatch tab, below Grid Tuning and the contract. The section shows once the settlement has reached Village or the player owns 5 plants.
- Affordable nodes add to the Dispatch tab badge count.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_village` (grants $2K Lab) for tier 1. `preset_megacity` (grants $250M Lab) for keystones.

- **Initial state.** After `preset_village`, `#rd-bank-tag` reads `$2.00K Lab`, `#rd-nodes-count` reads `0 / 7`, the three tier-1 nodes are enabled at `$800 Lab`, and `rd_phys_2` reads `T1 req · $35K` and is disabled. (observed on d34cc0a)
- **Buy a node.** Click `#rd-node-rd_econ_1`. The bank reads `$1.20K Lab`, the count `1 / 7`, the node's cost `Owned ✓`, and `#tel-demand-mod` rises to `130% pull`. `readSave().techTree` is `{ rd_econ_1: true }`, and after `page.reload()` the node still reads `Owned ✓`. (observed on d34cc0a)
- **Keystone seals others.** After `preset_megacity`, click `rd_phys_1`, `rd_phys_2`, `rd_phys_3`, `rd_econ_1`, and `rd_econ_2` in order. The count reads `5 / 7` and the status reads `Keystone: ⚡ Zero-Point Key ✓`. `#rd-node-rd_econ_3` reads `Sealed`, has class `locked-out`, and is disabled. `rd_astro_3` also reads `Sealed`. (observed on d34cc0a)
- **Collapse.** Click `#btn-toggle-rd`. `#rd-tree-body` hides. (from code, not run)

## Gotchas

- Lab credit is shared with the upgrade discount. Any upgrade bought first spends up to 35% of its price from the Lab bank, which can leave too little for a node.
- Clicking a disabled node with Playwright `click()` waits 30 s and times out. Check `isDisabled()` first.
- The tree belongs to the current world. Seeding a new world resets it.
