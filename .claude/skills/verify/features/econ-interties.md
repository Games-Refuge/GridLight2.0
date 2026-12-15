# Regional interties

The "Regional Intertie Map" lets the valley export power to neighbouring towns. Each intertie costs cash once, then draws a fixed export load in return for a bonus. It needs enough reliable supply to energize. Sustained brownout trips every intertie open.

## Sub-features

- `tie-list` renders cards `#tie-card-<id>` with `[data-role="btn"]`. Visibility and `locked` rules match the megaproject cards.
- `tie-build`: the button shows the cost and is disabled when money is short or supply is too low. The description then begins `Needs X reliable supply ·`, or `Clear valley brownout first ·` during a brownout. Building energizes the tie and shows a toast `<name> intertie energized!`.
- `tie-toggle`: a built tie's button reads `Exporting ✓`, `Paused`, `Low MW`, `Brownout`, or `Wait Ns` (15 s cooldown). Opening a tie is refused during a contract or incident.
- `tie-trip`: 5 s of accumulated brownout opens every active tie. The log reads `Sustained brownout tripped Regional Intertie breakers (15s cooldown).`
- `tie-load` shows the total export in `#intertie-load-tag` (`Export: X` or `0 W export`).

| Intertie | Unlock | Cost | Export | Effect |
| --- | --- | --- | --- | --- |
| `tie_harbor` Foggy Port Harbor | Town | $8.5K | 120 kW | +18% retail tariff, +8% export rate |
| `tie_mine` Deep-Rock Mine | City | $160K | 1.5 MW | All plant build costs -15% |
| `tie_alpine` Alpine Pumped Ridge | Metro Area | $3.2M | 18 MW | +240 s storage, +25% growth speed |
| `tie_spaceport` Equatorial Spaceport | Megacity | $450M | 3.5 GW | ×1.35 all plant output, +50% Lab rate |

The required supply is 90% of civic demand plus fixed loads plus 85% of the tie's own draw.

## How to get to it (user POV)

- Dispatch tab, between Available Upgrades and Skyline Mega-Projects. Shows from Town, or once any tie is built.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_megacity`. Run with `--fast-clock`.

- **List.** Harbor, Mine, and Alpine are enabled at `$8.5K`, `$160K`, and `$3.2M`. Spaceport reads `Needs 6.2 GW reliable supply · ...` and is disabled. (observed on d34cc0a)
- **Build.** Click `#tie-card-tie_harbor [data-role="btn"]`. The tag reads `120 kW`, the button `Wait 15s`, and `#intertie-load-tag` `Export: 120 kW`. The save has `tieBuilt.tie_harbor: true`. (observed on d34cc0a)
- **Trip.** Hold a brownout for 5 s with a tie active. All ties open with the trip log. (from code, not run)

## Gotchas

- Like megaprojects, an intertie's draw is fixed load that lowers the population ceiling.
- The Spaceport needs far more supply than the Megacity preset gives.
