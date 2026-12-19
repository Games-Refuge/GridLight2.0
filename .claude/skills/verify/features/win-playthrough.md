# Win playthrough: fresh save to Kardashev Ascension

The whole game, played end to end through the UI and timed like a speedrun. A fresh hamlet grows to Ecumenopolis, launches a Colony Ark to seed world 2 (which unlocks space), wins 4 rival sectors with the drone swarm, and builds the four Kardashev wonders. On `d758014`, the fourth wonder (Matrioshka Stellar Brain) completes Home-Star Type-II (`Type-II Complete ✦`, `space.ascended === true`) and unlocks cosmic scales rather than opening `#victory-modal`; on builds where it opens `#victory-modal` ("Kardashev Type-III Ascension" / "Universal Gridlight"), closing it continues in endless mode and stays closed after a reload. Each run records 19 phase splits in game time. The committed dataset in `../speedrun/` uses them to track how long the game is.

## Sub-features

- `win-planet-growth` grows the city through all 11 sizes, Hamlet to Ecumenopolis, by cranking and buying plants and upgrades only.
- `win-ark` launches the Ladder tab Colony Ark at Ecumenopolis (two clicks), which resets to a Hamlet on world 2 and unlocks space.
- `win-sectors` builds drone wings and engages the rival swarm until 4 sectors are won.
- `win-wonders` builds the 4 Kardashev wonders. Lab credit comes from sector wins; the lab slider is not needed.
- `win-victory` opens `#victory-modal` with worlds, sectors, badges, and play time.
- `win-endless` closes the modal with `#victory-close-btn`; the save records `space.ascended` and `space.ascensionShown`, and the modal stays closed after a reload.
- `win-splits` records 19 game-time splits per run (`splits.json`) and, with `WIN_RECORD=1`, appends them to `../speedrun/runs.jsonl`.

## How to get to it (user POV)

- Play a fresh save. There is no shortcut: this is the game's single ending.
- For the end screen alone, see `space-victory.md`, which reaches it through Test panel cheats.

## Driving it with gl.mjs

Preconditions:

- Fresh save; run with `--fast-clock`, which pauses the fake clock so game time moves only through `advance()`. The recipe throws without it.
- No cheats. The recipe never opens the Test panel.

- **One command.** `node gl.mjs run recipes/win-playthrough.mjs --fast-clock` uses the `standard` profile and takes about 2 min of wall time for about 1 h 35 min of game time. `WIN_PROFILE=fast` takes about 35 s for about 2 h. (observed on d34cc0a)
- **Planet growth.** Every `cycle` game-s (20 for `standard`, 120 for `fast`), the bot cranks 15 times at 10 clicks per game-second while under $200. It then clicks every enabled `#upgrades-list .upgrade-card` and the last visible affordable `#plants-list .plant-card`. `fast` first selects `[data-buy="max"]`. (observed on d34cc0a)
- **Ark.** On the `ladder` tab, the first click on `#prestige-btn` arms "Confirm: Launch Ark to Tidal Archipelago (+1 Seed)?" and the second launches it. The HUD returns to "Hamlet", then "Empire · 2 Worlds", and `#btn-view-space` appears. (observed on d34cc0a)
- **Sectors.** In space view, on the `space-swarm` tab: click `#btn-build-drones` up to 5 times while enabled, then click `#btn-swarm-engage` when it reads "Engage…". (observed on d34cc0a)
- **Wonders.** On the `space-sector` tab, click `#wonder-card-<id> [data-role="btn"]` for `kw_starlifter`, `kw_wormhole`, `kw_penrose`, `kw_matrioshka` in that order when enabled. (observed on d34cc0a)
- **Splits.** After every simulated frame (4–5 game-s), one `page.evaluate` reads `#hud-city-size`, `#space-tel-sectors`, each `#wonder-card-<id> [data-role="tag"]` ("Online"/"Ascended"/"Complete"), `#wonder-card-kw_matrioshka [data-role="tag"]`, and `#victory-modal.open`, and stamps the game time of each first occurrence. The log prints `SPLIT <name> at <t> game-s`. The final `gameSec` matched the victory modal's "Total Play Time" in every checked run. (observed on d34cc0a)
- **Victory and endless.** After about 800 ms of real time (the modal's CSS fade), if `#victory-modal.open` is visible the recipe asserts the title matches `Kardashev Type-III Ascension` or `Universal Gridlight`, `#vic-sectors-val` is at least 4, closes the modal, and checks `ascended` + `ascensionShown`. On `d758014` (where Matrioshka completes Home-Star Type-II without opening `#victory-modal`), it asserts `#space-wonders-sub` and `#wonder-card-kw_matrioshka [data-role="tag"]` match `Complete`/`Ascended`, `#space-tel-sectors` is at least 4, and `readSave().space` records `ascended: true` and `wonders.kw_matrioshka: true`. In both paths it checks all 19 splits in order, reloads, dismisses `#offline-modal` if shown, and confirms `space.ascended` persists with `#victory-modal` closed. (observed on d758014)
- **Proof.** The evidence dir holds `splits.json` (the run record), `speedrun-line.json`, one PNG per split unless `WIN_SHOTS=0`, `after-reload-endless.png`, `log.txt` with `SPLIT` lines, and `errors.json` (`[]` on d34cc0a).
- **Dataset.** `WIN_RECORD=1` appends the run to `../speedrun/runs.jsonl` only after every check passed. `node speedrun-report.mjs --write` refreshes the tables in `../speedrun/README.md`. (observed on d34cc0a)
- **Video.** `WIN_FRAMES_EVERY=10` writes `frames/` and `frames.jsonl`. `swift video/encode-splits.swift <out>/frames.jsonl <out>/splits.json <out>/win.mp4` renders an MP4 with a speedrun timer panel (macOS only). (observed on d34cc0a)

## Gotchas

- Runs are not deterministic: weather, events, and battles use unseeded randomness. Compare medians of 5 or more runs, never single runs.
- Five or more sectors can be won before the fourth wonder is bought, so `#vic-sectors-val` can read "5 Sectors". Wonders often land between sector wins, so splits are reported in the order they happened.
- The game's crank limiter refills from `performance.now()`, which the paused clock moves only through `advance()`. Clicks with no game time between them are wasted, which is why the bot paces cranks.
- An unpaused fake clock (before this recipe version) let wall time leak into game time: the counter read about 80 s less than the game's own play time. Do not remove the `pauseAt` in `gl.mjs`.
- Click wonders by id. Positional locators over the live list skip a card once an earlier one is bought.
- The bot ignores crises, contracts, policy, market, R&D, tuning, and stations. That it still wins proves none of them gate the ending. It does not prove that they work; see their own feature files.
- `WIN_STALL_SEC` (default 3600) fails the run when no split lands for that long. `WIN_MAX_GAME_SEC` (default 21600) bounds the whole run. If a balance change slows the game, raise them deliberately and say so.
- The bot launches the Ark only once. A second Ark would reset cash that the wonders need.
- After a reload in space mode `#crank-btn` is hidden; wait for `#hud-money`.
