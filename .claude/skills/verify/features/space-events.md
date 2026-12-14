# Deep-space events

About every 80 to 135 s while no battle is running, a random deep-space event appears: Solar Superflare, Rogue Swarm Probe Raid, Derelict Dyson Relay, or Subspace Trade Convoy. The player has 22 s to choose a risky option A or a safe option B. If the player does not choose, the game picks B. The chosen option runs for the event's duration, and the cash and Lab it earns are paid when it ends.

## Sub-features

- `event-card` is `#space-event-section` in the Sector tab, with `#space-ev-name`, `#space-ev-status` ("Auto-fallback in Ns" or "Active · Ns left"), and `#space-ev-tag`.
- `event-choice-a` is `#space-ev-btn-a`. It is disabled if the option needs Bastion TWh or 10 drones that the player does not have, and `#space-ev-a-rew` shows the cost or need.
- `event-choice-b` is `#space-ev-btn-b`, the safe option.
- `event-progress` is `#space-ev-bar-row` with `#space-ev-fill` and `#space-ev-timer` while the event runs.
- `event-hud-pill` is `#hud-space-event-pill` ("⚠️ <name> · Ns"). Clicking it opens the Sector Map and the Sector tab.
- `event-badge` is `#space-event-badge`, which reads "⚠️" while an event is pending.

## How to get to it (user POV)

- Wait in space until a toast reads "Space Event: <name>!", then click the HUD pill or open the Sector tab.

## Driving it with gl.mjs

Preconditions:

- Apply `preset_space`. To skip the random wait, use the Test panel button `[data-cheat="space_event"]` ("☄️ Space Event"), which makes a random event pending. Say in the report that the cheat spawned it.

Steps:

- **Pending (observed on d34cc0a).** After `space_event`, `#space-event-section` is visible. In this run it showed "Derelict Dyson Relay" with status "Auto-fallback in 21s". The `#space-ev-a-rew` tag read "-10TWh", the pill read "⚠️ Derelict Dyson Relay · 21s", and the badge read "⚠️".
- **Pill jump (observed on d34cc0a).** From the Swarm tab, click `#hud-space-event-pill`. `hud().activeTab` becomes `space-sector`.
- **Choose A (observed on d34cc0a).** Click `#space-ev-btn-a`. The status changes to "Active · 30s left" and the choice buttons hide. The tag shows cash so far ("+$837.8", rising to "+$46.10K"). When it ended, `readSave()` showed +$77.1K money and +$19.9K Lab across the window.
- **Auto-fallback (observed on d34cc0a).** Spawn another event and do not click. After 23.5 s it is active with `choice: "b"` (Subspace Trade Convoy, "Standard Toll").
- **Proof.** Screenshots `event-pending`, `event-active`, and `event-fallback`. `errors.json` was `[]`.

## Gotchas

- These numbers come from the code. `rate` is honest income per second.
  - **Flare.** Option A needs 10 TWh (5 with Aegis), drains `max(req, 20%)` of the Bastion (10% with Aegis), gives ×1.45 relay efficiency, and pays `max(40, rate×22)` Lab. Option B gives ×1.15 relay efficiency.
  - **Raid.** Option A needs 10 drones and earns `rate×75` cash while player TW is at least `max(12, 65%` of rival TW). Below that it loses drones and Bastion, and relay efficiency drops to ×0.70. Option B gives ×0.80 relay efficiency.
  - **Derelict.** Option A has the same TWh need as Flare and pays `rate×65` cash, `max(50, rate×28)` Lab, and +30 drones. Option B refills 45% of the Bastion maximum.
  - **Convoy.** Option A pays `rate×90` cash but cuts swarm TW by 25%. Option B pays `rate×25` cash.
- Events never start during a battle. They are a real Lab source (Flare A, Derelict A).
- The event panel stops refreshing once hidden, so after an event ends the stale text ("1s left") stays in the hidden DOM. Check visibility, not text.
