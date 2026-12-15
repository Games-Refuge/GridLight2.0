# Victory: Kardashev Type-III Ascension

Building the Matrioshka Stellar Brain wins the game. The `#victory-modal` dialog "🌌 Kardashev Type-III Ascension!" opens with four stats: worlds, sectors, challenges and medals, and play time. It also states the Ascension Blessing ("All Output ×2.5 · Lab R&D ×2 · 100% Colony Condition"). The player closes it with "Continue in Endless Transcendence" and keeps playing. It does not open again.

## Sub-features

- `victory-open` adds the class `open` to `#victory-modal` when `space.ascended && !space.ascensionShown`.
- `victory-stats` are `#vic-worlds-val`, `#vic-sectors-val`, `#vic-badges-val` ("challenges / 3 · medals / 24"), and `#vic-time-val`.
- `victory-continue` is `#victory-close-btn`. It sets `ascensionShown`, saves, and closes the modal.

## How to get to it (user POV)

- Win 4 sectors, build the first three wonders, then buy the Matrioshka Stellar Brain (see [space-wonders.md](space-wonders.md)).

## Driving it with gl.mjs

Preconditions:

- Apply `preset_space`, then `[data-cheat="wonders_ready"]`, then buy the four wonders in order through `#wonder-card-<id> [data-role="btn"]`. Say in the report that cheats set up the win state. The real path is in [space-swarm-combat.md](space-swarm-combat.md) and [space-wonders.md](space-wonders.md).

Steps:

- **Opens (observed on d34cc0a).** After the Matrioshka click, `#victory-modal` has the class `modal-backdrop open` and is visible. `#vic-worlds-val` reads "2 Worlds", `#vic-sectors-val` "4 Sectors", `#vic-badges-val` "0 / 3 · 6 / 24", and `#vic-time-val` "4s". A toast reads "🌌 KARDASHEV TYPE-III ASCENSION ACHIEVED!".
- **Continue (observed on d34cc0a).** Click `#victory-close-btn`. The modal loses `open`, and `readSave().space` shows `ascended: true, ascensionShown: true`.
- **No reopen (observed on d34cc0a).** After `page.reload()`, the modal stays closed, and `#space-wonders-sub` reads "Type-III Ascended ✦". `hud().power` jumped from 23.8 TW to 127.9 TW swarm.
- **Proof.** Screenshot `victory` (the modal over the blurred Sector Map) and `after-reload`. `errors.json` was `[]`.

## Gotchas

- The modal is filled when it opens. After a reload the hidden DOM holds the HTML defaults ("0 / 24", "0m"). Read the stats only while it is open.
- Closing it is the only way to set `ascensionShown`. If the page reloads before the click, the modal opens again.
- After ascension the swarm, the sectors, and the Endless sectors (tier 5 and up, "Kardashev Armada N" after tier 6) keep running.
