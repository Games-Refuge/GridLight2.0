# Industrial contracts

"Industrial Contract" offers a 45 s job that adds a civic load surge. If the grid carries it without 4 s of brownout, the contract pays cash and Lab credit. A brownout trips the breaker and voids the payout. The contract tier follows the settlement size.

## Sub-features

- `contract-offer` shows the tier name (`#contract-name`), the projected payout (`#contract-reward`, `+$cash · +$lab Lab`), and a status tag (`#contract-status-tag`, `45s · +N% load`). `#contract-sub` is a readiness hint: either `Reserve ready ✓`, or `Cover +X kW via battery, Eco/Over trim, or crank` when the battery cannot carry the surge.
- `contract-accept`: `#contract-action-btn` reads `Accept`. It starts a 45 s run. The tag reads `Active · Ns left`, the sub reads `Holding +N% civic load surge` (plus `· Brownout Xs!` while short), the button reads `Cancel`, and `#tel-load-phase` reads `contract`.
- `contract-cancel` stops the run with no payout and a 10 s cooldown.
- `contract-complete` pays the accrued cash (at least $10) and Lab, logs `<name> fulfilled! Paid +$X & +$Y Lab.`, adds 1 to `contractsDone`, and starts a 30 s cooldown.
- `contract-trip`: 4 s of accumulated brownout ends the run with no payout. It logs `<name> breaker tripped by brownout. 20s cooldown.` and starts a 20 s cooldown.
- `contract-cooldown`: the button reads `Wait Ns` and is disabled.
- `contract-crisis-block`: while a crisis is pending or active, the button reads `Hold` and is disabled. The sub reads `Clear active Valley Incident before starting a Contract.`

Tiers (surge): Timber Sawmill Run (Village, +18%), Electric Kiln Firing (Town, +20%), Streetcar Rush Charter (City, +22%), Aluminum Smelter Batch (Metro Area, +24%), AI Cluster Training Run (Metropolis, +25%), Synchrotron Beam Shot (Megacity Cluster, +26%), Antimatter Cyclotron Run (Continental City, +28%). Payout scales with steady income × (95 + surge × 120) seconds, plus 30% under the Zoning policy and 25% with the Clearinghouse R&D node.

## How to get to it (user POV)

- Dispatch tab. The section shows once the tutorial is done, the settlement has reached Village, and average supply is at least 1.5 kW (or a contract has already run).

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_megacity` for a contract that succeeds. `preset_village` shows the trip path. Run with `--fast-clock`.

- **Offer.** After `preset_megacity`, the card reads `AI Cluster Training Run`, `+$717.2M · +$177.7M Lab`, `45s · +25% load`, and `+25% load for 45s · Reserve ready ✓`. (observed on d34cc0a)
- **Accept and complete.** Click `#contract-action-btn`. The tag counts down `Active · 41s left` … `1s left` while `#status-pill` reads `On Battery`. Then the tag reads `Cooldown · 27s`, the button `Wait 27s`, and the log `AI Cluster Training Run fulfilled! Paid +$705.7M & +$174.8M Lab.` Money rises from $1.62B to $2.66B, and `readSave().contractsDone` is 1. (observed on d34cc0a)
- **Trip.** After `preset_village` the population grows past Town, so the offer is Electric Kiln Firing with `Cover +12.0 kW via battery...`. Accept it. Within 4 s the status pill reads `Brownout · 22%`, the tag reads `Cooldown · 20s`, and the log reads `Electric Kiln Firing breaker tripped by brownout. 20s cooldown.` No payout is made. (observed on d34cc0a)
- **Crisis block.** After `spawn_crisis`, the button reads `Hold` and the sub reads `Clear active Valley Incident before starting a Contract.` (observed on d34cc0a)

## Gotchas

- The reward line is a projection. The actual payout accrues each second from live income, so it differs by a few percent.
- During a contract, population growth is capped so the surge still fits. A running contract also delays the next crisis.
- You cannot pause a megaproject or open an intertie while a contract is active.
- Village with only the preset plants cannot carry the surge. Buy storage or more plants first, or the contract trips.
