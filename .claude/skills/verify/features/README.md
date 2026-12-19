# Gridlight verification map

This directory is the maintained source for verifying what a Gridlight player can do. Read this index before driving the game, then use the matching feature file as the recipe. Commands assume the working directory is `.claude/skills/verify/scripts`. Run `./check-map.sh` after editing any file here.

## Index

Recipes are scripts in `scripts/recipes/`. A feature without a recipe is driven by hand-written steps modules that follow its file.

### End to end

| Feature | File | Recipe |
| --- | --- | --- |
| Fresh save to the victory modal, no cheats | [win-playthrough.md](win-playthrough.md) | `win-playthrough.mjs --fast-clock` |

Run times per phase are tracked in [`../speedrun/README.md`](../speedrun/README.md) (dataset `../speedrun/runs.jsonl`).

### Planet: core loop and Dispatch tab

| Feature | File | Recipe |
| --- | --- | --- |
| Crank, earn, buy generation | [crank-and-buy.md](crank-and-buy.md) | `crank-and-buy.mjs` |
| Onboarding tutorial | [tutorial.md](tutorial.md) | `planet-economy.mjs --fast-clock` |
| Gauges, tariff, telemetry | [econ-tariff-telemetry.md](econ-tariff-telemetry.md) | `planet-economy.mjs --fast-clock` |
| Available upgrades | [econ-upgrades.md](econ-upgrades.md) | |
| Grid tuning panel | [econ-grid-tuning.md](econ-grid-tuning.md) | `planet-economy.mjs --fast-clock` |
| Plant maintenance and overhaul | [econ-maintenance.md](econ-maintenance.md) | |
| Industrial contracts | [econ-contracts.md](econ-contracts.md) | `planet-economy.mjs --fast-clock` |
| Valley incidents (crises) | [econ-crises.md](econ-crises.md) | `planet-economy.mjs --fast-clock` |
| R&D lab tech tree | [econ-rd-tree.md](econ-rd-tree.md) | `planet-economy.mjs --fast-clock` |
| Skyline megaprojects | [econ-megaprojects.md](econ-megaprojects.md) | |
| Regional interties | [econ-interties.md](econ-interties.md) | |
| Weather and day/night | [econ-weather-daynight.md](econ-weather-daynight.md) | |
| HUD event pills (peak, incident, challenge) | [econ-hud-pills.md](econ-hud-pills.md) | |

### Policy, Market, Ladder tabs

| Feature | File | Recipe |
| --- | --- | --- |
| Charter, approval, regime | [policy-governance.md](policy-governance.md) | `policy-market-ladder.mjs --fast-clock` |
| Executive decrees | [policy-decrees.md](policy-decrees.md) | `policy-market-ladder.mjs --fast-clock` |
| Policy acts | [policy-acts.md](policy-acts.md) | `policy-market-ladder.mjs --fast-clock` |
| Imperial space doctrine | [policy-space-doctrine.md](policy-space-doctrine.md) | `space-empire.mjs --fast-clock` |
| Energy exchange (stocks) | [market-exchange.md](market-exchange.md) | `policy-market-ladder.mjs --fast-clock` |
| Settlement growth ladder | [ladder-city-sizes.md](ladder-city-sizes.md) | |
| Colony Ark / prestige | [ladder-prestige.md](ladder-prestige.md) | `policy-market-ladder.mjs --fast-clock` |
| Colony perks | [ladder-colony-perks.md](ladder-colony-perks.md) | `policy-market-ladder.mjs --fast-clock` |
| Utility medals | [ladder-medals.md](ladder-medals.md) | |

### Space empire (after the first Ark)

| Feature | File | Recipe |
| --- | --- | --- |
| Sector tab: relay bus, stations | [space-sector.md](space-sector.md) | `space-empire.mjs --fast-clock` |
| Swarm combat and sectors | [space-swarm-combat.md](space-swarm-combat.md) | `space-empire.mjs --fast-clock` |
| Deep-space events | [space-events.md](space-events.md) | |
| Sister worlds and colonies | [space-colonies.md](space-colonies.md) | `space-empire.mjs --fast-clock` |
| Kardashev wonders | [space-wonders.md](space-wonders.md) | |
| Victory modal | [space-victory.md](space-victory.md) | |

### System tab and app shell

| Feature | File | Recipe |
| --- | --- | --- |
| Console tabs | [console-tabs.md](console-tabs.md) | `views-and-shell.mjs` |
| Views and renderers (Sector Map, 2D/3D) | [views-and-renderers.md](views-and-renderers.md) | `views-and-shell.mjs` |
| Save, export, import, wipe | [save-and-transfer.md](save-and-transfer.md) | `save-and-transfer.mjs` |
| Offline earnings | [system-offline-earnings.md](system-offline-earnings.md) | `views-and-shell.mjs` |
| Settings | [system-settings.md](system-settings.md) | `views-and-shell.mjs` |
| Challenge runs | [system-challenges.md](system-challenges.md) | `views-and-shell.mjs` |
| Test panel (cheats) | [system-test-panel.md](system-test-panel.md) | |
| Header, dispatch log, toasts | [system-header-log-toasts.md](system-header-log-toasts.md) | |
| Keyboard shortcuts and Watch Mode | [system-shortcuts-watch-mode.md](system-shortcuts-watch-mode.md) | `views-and-shell.mjs` |
| Mobile layout | [system-mobile-layout.md](system-mobile-layout.md) | `mobile-layout.mjs --mobile` |

## Baseline preconditions

- `node gl.mjs doctor` prints only `OK` lines, and its revision is the build you mean to prove.
- Every run starts from a fresh save in its own browser context. There is nothing to seed or reset.
- To reach late-game state for a single-feature check, open the Test panel (`#btn-cheat-toggle`) and pick a preset (`[data-cheat="preset_village"]`, `preset_megacity`, `preset_ecumeno`, `preset_space`). Say in the report that a preset set the precondition. To prove the game is reachable without cheats, use `win-playthrough`.

## Driving conventions

- Write each recipe as a steps module and run it with `node gl.mjs run <file>`. Put reusable recipes in `scripts/recipes/`.
- Use the ids and data attributes listed in `SKILL.md` and in each feature file, never canvas coordinates. The exception is the scene canvas crank (`#scene-canvas`).
- Click and press keys like a player would. The game state is closed over on purpose. Observe it through the HUD, the DOM, and `readSave()`.
- For anything that takes game time (growth, cooldowns, offline earnings), run with `--fast-clock` and call `advance(sec)` instead of waiting.

## Proof and skip reporting

- Give each feature a before/after screenshot pair, HUD snapshots in `log.txt`, and an empty `errors.json`.
- For a mutation, show the decoded save (`readSave()`) and the UI after `page.reload()`.
- Name the feature id and entry point with every artifact.
- Report an entry point you could not reach together with the attempted step and the unmet precondition. Do not count a skipped entry point as verified through another one.
- Each driving step carries "(observed on <rev>)" or "(from code, not run)". Update the marker when you run the step on a new revision.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior, then four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with gl.mjs` (which opens with `Preconditions:` and pairs each action with its exact step and observable result), and `Gotchas`. `scripts/check-map.sh` enforces this.
