# Valley incidents (crises)

A "Valley Incident" is a timed event that asks the operator to choose between two 30 s responses. Choice A pays more but adds load, and 4 s of brownout during it trips the response. Choice B is the safe fallback. If the player does nothing for 25 s, B is chosen automatically. An HUD pill and the Dispatch tab badge flag a pending incident.

## Sub-features

- `crisis-pending`: `#crisis-section` shows `#crisis-name`, `#crisis-desc`, and two buttons, `#crisis-btn-a` and `#crisis-btn-b`. Each has a title, a payout preview (`+$X`, `+$X · +Lab`, or `Fallback`), and an effect line. `#crisis-status-tag` reads `Auto-fallback in Ns`.
- `crisis-choose` runs the picked response for 30 s. The choice buttons hide, a progress bar (`#crisis-bar-row`) shows, the tag reads `Active · Ns left`, `#crisis-reward-tag` shows the running payout estimate, and `#tel-load-phase` reads `incident`.
- `crisis-auto-fallback` picks B after 25 s and logs `<name>: Auto-fallback <B title> engaged (30s).`
- `crisis-trip`: during A, 4 s of brownout ends the response with no payout and -5 approval. It logs `<name> response tripped by brownout (-5% Approval).`
- `crisis-clear` pays the accrued cash (and Lab for some A options), adds approval for A, and logs `<name> cleared! +$X`.
- `crisis-pill`: `#hud-crisis-pill` reads `⚡ <name> · Ns`. Clicking it zooms to the active planet and opens the Dispatch tab.
- `crisis-badge`: the Dispatch tab badge shows `⚡` while the incident is pending.

Incident types:

| Incident | Unlock | A | B |
| --- | --- | --- | --- |
| Ridge Ice Storm | Village | De-Ice Lines: +22% load, +5 approval | Feather Blades: -40% wind and river output, -4 approval |
| Geomagnetic Aurora | Town | Inductive Shunt: +18% load, 65% battery efficiency, +Lab | Ground Coils: -15% steady output |
| Medical Cooling Surge | Town | Priority Feed: +28% load, +8 approval | Rolling Shed: -12% load, -15% tariff, -10 approval, no cash |
| Orbital Compute Burst | Metro Area | Full Bus Link: +35% load, +cash and +Lab | Throttle Queue: +10% load, safe payout |

## How to get to it (user POV)

- Incidents start on their own once the tutorial is done and the settlement has reached Village. The timer starts at 95–140 s and only counts down after that point, and later incidents come 95–140 s apart (half that in the Volatile challenge). None spawn while a contract is active.
- Click the HUD pill or open the Dispatch tab. The section sits at the top of the tab.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_village`, `fill_bat`, then `spawn_crisis`. The cheat marks the tutorial done, cancels any contract, and picks a random eligible incident. At Village that is always Ridge Ice Storm. Run with `--fast-clock`.

- **Pending.** After `spawn_crisis`, the tag reads `Auto-fallback in 24s`. A reads `De-Ice Lines / +$1.90K / +22% load for 30s · +5 Approval` and B reads `Feather Blades / +$634.3 / -40% Wind & River 30s · -4 Approval`. `#hud-crisis-pill` reads `⚡ Ridge Ice Storm · 24s` and the badge reads `⚡`. (observed on d34cc0a)
- **Pill jump.** Open the Policy tab, then click `#hud-crisis-pill`. The active tab becomes Dispatch. (observed on d34cc0a)
- **Choose A.** Click `#crisis-btn-a`. The choices hide, the tag reads `Active · 30s left`, the reward tag reads `+$2.03K`, and the load phase reads `incident`. After 30 s the section hides and the log reads `Ridge Ice Storm cleared! +$2.02K`. `readSave().crisesResolved` is 1. (observed on d34cc0a)
- **Choose B.** Spawn again and click `#crisis-btn-b`. The reward tag reads `+$466.4` right away, and after 30 s the log reads `Ridge Ice Storm cleared! +$285.7`. (observed on d34cc0a)
- **Auto-fallback.** Spawn again and `advance(26)` with no click. The tag reads `Active · 28s left`, the log reads `Ridge Ice Storm: Auto-fallback Feather Blades engaged (30s).`, and the save has `choice: "b"`. (observed on d34cc0a)
- **Natural spawn.** At Megacity after about 2 minutes of game time, `#tel-load-phase` read `incident` with no cheat. (observed on d34cc0a)
- **Trip.** Pick A while supply cannot carry the surge. After 4 s of brownout the response ends with the trip log. (from code, not run)

## Gotchas

- The B preview overstates the payout. Feathering cuts the output that B's income estimate is based on. In the observed run B previewed `+$692.9` and paid `+$285.7`.
- A pending or active incident blocks contracts, megaproject pauses, and intertie disconnects.
- `spawn_crisis` replaces any incident already running.
- Approval changes only matter once a Council is chartered (Village). Before that, approval is pinned at 75.
