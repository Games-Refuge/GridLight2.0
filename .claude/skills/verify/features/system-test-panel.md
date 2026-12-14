# Test panel (playtest cheat deck)

A player-visible "Playtest Cheat Deck" (`#cheat-panel`) that jumps to later stages, adds resources, fast-forwards time, and triggers events. It opens from the header "🛠️ Test" button, Shift+D, the System tab button, or a URL hash. Every action logs "[Playtest] <msg>" to the dispatch log, toasts "🛠️ <msg>", and saves. Use it to set preconditions for other features; this file covers the panel itself.

## Sub-features

- `cheat-open` toggles the panel (`#cheat-panel.open`) from `#btn-cheat-toggle` (which also flips `aria-expanded` and its `active` class), Shift+D outside text inputs, and `#btn-system-cheat`. `#cheat-close-btn` ("✕ Close") closes it. Opening it ends Watch Mode.
- `cheat-hash` reads the URL hash on load and on `hashchange`: `#playtest`, `#cheat`, `#cheats` open the panel; `#2d`, `#opta`/`#3da`, `#optb`/`#3db` set the renderer without a toast.
- `cheat-render` has a renderer row (`#cheat-panel [data-render-mode]`), the same as the HUD bar.
- `cheat-actions` are the `[data-cheat]` buttons in four groups. Toasts observed on d34cc0a, in panel order:

| `data-cheat` | Label | Toast after "🛠️ " |
| --- | --- | --- |
| `preset_village` | Village | Jumped to Village ($15K, Government & Market unlocked). |
| `preset_megacity` | Megacity | Jumped to Megacity ($2B, Nuclear baseload online). |
| `preset_ecumeno` | Ecumenopolis | Jumped to Ecumenopolis (540B pop · Colony Ark ready). |
| `preset_space` | 🚀 Space Empire | Space Empire online (1 Sister World + Frontier). |
| `cash_10k` | +$10K | Added +$10.00K cash. |
| `cash_x10` | ×10 Cash | Cash multiplied to <money>. (adds $1,000 instead when money is under $100) |
| `lab_boost` | +Lab R&D | Added +<max($25K, 25% of cash)> Lab R&D credits. |
| `tier_up` | +1 City Tier | Advanced settlement to <size>. |
| `fill_bat` | Fill Bat & Tune | Battery 100% charged & all plants overhauled (+8% tune). |
| `time_1m` | +1m | Fast-forwarded simulation +1m. |
| `time_15m` | +15m | Fast-forwarded simulation +15m. |
| `toggle_day` | Noon/Night | Clock set to High Noon (12:00). / Clock set to Evening Peak Night (20:38). |
| `spawn_orb` | ⚡ Ball Orb | Ball Lightning orb spawned across the valley sky. |
| `spawn_crisis` | ⚠️ Crisis | Triggered Grid Incident: <crisis name>. |
| `mkt_bull` / `mkt_bear` | 📈 Bull Mkt / 📉 Bear Mkt | Triggered Exchange Bull Rally (+35% quotes). / Triggered Exchange Bear Selloff (-30% quotes). |
| `reset_cd` | 0s Cooldowns | Cleared all grid, policy, stock, diplomacy & space cooldowns. |
| `space_world` | +1 Sister World | Commissioned Sister World #<n> on Laser Relay network. |
| `space_drones` | +100 Drones | Added +100 Autonomous Drones (<n> active). |
| `space_bastion` | Fill Bastion TWh | Orbital Battery Bastion charged to <n> TWh. |
| `space_stations` | +1 All Stations | Upgraded all 4 Orbital Hex Stations +1 Level. |
| `space_event` | ☄️ Space Event | Deep-Space Event triggered: <event name>. |
| `space_win` | ⚔️ Win Sector | Sector <n> (<name>) conquered (+15% permanent output)! |
| `wonders_ready` | 🌌 Wonders Ready | 4 Sectors liberated + $2.00T Cash & $200B Lab — all Kardashev Wonders ready! |
| `win_challenge` | 🏆 Win Challenge | Completed Challenge: <name> (<n>/3 won)! |

## How to get to it (user POV)

- Click "🛠️ Test" in the console header, press Shift+D, or use "Toggle Playtest Cheat Deck" in System → Display & 3D.
- Open the game with `#playtest` at the end of the URL.

## Driving it with gl.mjs

Preconditions:

- Fresh save.

- **Toggle.** `#cheat-panel` starts hidden with `aria-expanded="false"`. Click `#btn-cheat-toggle`: it is visible, has `open`, and `aria-expanded="true"`. `#cheat-close-btn` closes it. (observed on d34cc0a)
- **Shift+D.** `page.keyboard.press('Shift+D')` opens it; a second press closes it. With focus in `#save-code-box` the press types "D" and the panel stays closed. (observed on d34cc0a)
- **Closes Watch Mode.** Press `w` (Watch Mode on), then Shift+D: the panel opens and `body.watch-mode` is gone. (observed on d34cc0a)
- **All actions.** Click every `[data-cheat]` in panel order on one save. Each shows the toast in the table, and the latest dispatch line is "> [Playtest] <msg>" except when the action itself logs later lines (presets unlock features and log those after). `errors.json` is `[]`. (observed on d34cc0a) Order matters: run from a fresh save, `preset_village` reads money "$0.35 -> $15.00K" and size "Hamlet -> Village"; `preset_megacity` "Village -> Megacity", $2.00B; `preset_ecumeno` "Megacity -> Ecumenopolis", $50.01T; `preset_space` "Empire · 2 Worlds" and space mode on.
- **Hash on load.** `page.goto(<file url> + '#playtest')`: the panel is open after load. `#2d` on load sets `body[data-render-mode]` to `2d` and saves it; the hash stays until a renderer button or `V` clears it. (observed on d34cc0a)
- **Hash change.** `location.hash = '#optb'` switches to optB; `location.hash = '#cheats'` opens the panel. (observed on d34cc0a)

## Gotchas

- The panel is height-limited and scrolls; the "Space Empire, Wonders & Challenges" row is below the fold. Playwright's `click()` scrolls to it.
- Presets set `tutorialDone`, so they hide the tutorial without its completion toast.
- `time_15m` runs the real simulation for 900 s. It can shrink a small settlement (one diesel at 38 people fell to 8), so do not use it to "grow" an early save.
- `space_*` cheats unlock space if it is not already unlocked; `space_world`, `space_event`, `space_win`, and `wonders_ready` also switch to the Sector Map.
- Once in space mode, `#crank-btn` is hidden. After a reload or `goto`, wait for `#hud-money`, not the crank.
