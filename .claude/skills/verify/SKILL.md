---
name: verify
description: Drive the Gridlight browser game (single-file index.html, 2D canvas plus Three.js 3D modes) in headless Chromium through Playwright, exercise features the way a player does (clicks, hold-to-crank, tabs, save code), and capture screenshots, HUD readouts, and the decoded localStorage save as proof. Includes a no-cheat bot that plays a fresh save to the victory screen under a fast fake clock. Use it to confirm a change to index.html works in the running game, not just that it parses.
---

# Verify Gridlight

Gridlight is one self-contained `index.html` at the repo root. There is no build, no server, and no package manifest for the game. The user surface is the page: a scene canvas on the left with an HUD, and a console on the right with tabs. Progress lives in `localStorage` under `gridlight_save_v1`, autosaved every 5 s.

The harness is `scripts/gl.mjs`. It opens `file://<repo>/index.html` in a fresh Playwright browser context for every run, so each run starts from a new save and never touches a real player's browser.

## Launch

One-time setup (installs Playwright 1.61.0, whose Chromium revision 1228 is already cached in `~/Library/Caches/ms-playwright` on this Mac):

```sh
cd .claude/skills/verify/scripts && npm install
```

There is no long-lived process to start. Each `gl.mjs` call launches Chromium, loads the page, waits until `#hud-money` is visible (the ready signal; `#crank-btn` is hidden in space mode), runs the steps, and closes the browser.

```sh
cd .claude/skills/verify/scripts
node gl.mjs smoke                                  # load, HUD readout, one screenshot
node gl.mjs run recipes/crank-and-buy.mjs          # a scripted feature recipe
node gl.mjs run recipes/win-playthrough.mjs --fast-clock   # whole game, fresh save to victory, ~2 min; WIN_PROFILE=fast ~35 s
node gl.mjs run my-steps.mjs --out /path/to/dir    # your own steps, chosen evidence dir
```

Flags for `smoke` and `run`: `--out DIR` (evidence dir), `--headed` (visible window), `--mobile` (iPhone 13 emulation, for the mobile layout), `--cdn-three` (load real Three.js r170 from the CDN; see Gotchas), `--fast-clock` (Playwright fake clock; game time moves only when the steps call `advance(sec)`), `--fail-on-errors` (exit 1 when `errors.json` is non-empty).

If Chromium fails to launch because the cache is gone, run `npx playwright install chromium` inside `scripts/`.

## Doctor

Run this first, and again whenever anything looks off:

```sh
node .claude/skills/verify/scripts/gl.mjs doctor
```

It prints `OK`/`FAIL` for: `index.html` present, the repo revision under test (`git rev-parse --short HEAD`), and Chromium launching. It exits non-zero on any failure. Every run also logs the revision on its first line, so the evidence says which build it proved.

## Drive

A steps file is an ES module whose default export receives one object:

| Field | What it is |
| --- | --- |
| `page`, `context` | Playwright page and context, already on the loaded game |
| `hud()` | Snapshot of visible readouts: `money`, `income`, `power`, `pop`, `citySize`, `clock`, `status`, `supply`, `saved`, `activeTab`, `tutorialShown`, `tutorialStep`, `bodyClass` |
| `readSave()` | The `localStorage` save decoded from `GLS2.<base64 JSON>.<sig>` into the state object (`money`, `plants[]`, `tutorialDone`, ...), or `null` |
| `shot(name)` | Numbered screenshot into the evidence dir |
| `save(name, data)` | Write a JSON or text file into the evidence dir |
| `log(...)` | Print and append to `log.txt` |
| `advance(sec)` | With `--fast-clock` only: run `sec` of game time as frames of at most 4 s (`page.clock.fastForward`). The fake clock is otherwise paused, so game time moves only here, never with wall time. The game simulates any frame gap of 5 s or less directly, so this is real play, roughly 300–1,400x faster. Autosave, cooldowns, and day/night all follow it. |
| `flags` | Parsed CLI booleans: `{ fastClock, mobile, cdnThree, failOnErrors }` |

A thrown error marks the run FAIL, takes a `failure` screenshot, and exits 1. Write assertions as throws.

Stable handles (all from `index.html`):

- Crank: `#crank-btn`. A click cranks once. Holding the pointer down (`page.mouse.down()` over its box) auto-repeats. Space or Enter on the focused button also holds.
- Plants: `#plant-btn-<id>` where id is `dynamo`, `diesel`, `waterwheel`, `wind`, `solar`, and so on. The owned count is `[data-role="owned"]` ("Active: N"). Quantity mode: `[data-buy="1"|"10"|"max"]`.
- Console tabs: `.tab-btn[data-tab="grid|policy|market|ladder|system"]` on the planet, and `space-sector|space-swarm|space-planets` in space mode. Panels are `#tab-<name>`. `.tab-btn.active` marks the open one. The Grid tab is labelled "Dispatch".
- HUD: `#hud-money`, `#hud-income`, `#hud-power`, `#hud-pop`, `#hud-city-size`, `#hud-clock`, `#status-pill`.
- Views: `#btn-view-space` (Sector Map), `#btn-view-planet` (Zoom to Planet), `#btn-view-frontier`. Renderers: `#hud-render-bar [data-render-mode="2d|optA|optB"]`. The 3D camera readout is `#gl-cam-mode`.
- Save: `#btn-save-now`, `#btn-export-save`, `#btn-import-save`, `#save-code-box`, `#btn-wipe-save` (two clicks within 4 s). All are in the System tab.
- Tutorial: `#tutorial-card` (class `show` while active), `#tut-step-tag`, `#tut-skip-btn`.
- Test panel: `#btn-cheat-toggle` (header "Test" button, or Shift+D) opens `#cheat-panel`. Presets are `[data-cheat="preset_village|preset_megacity|preset_ecumeno|preset_space"]`. Close with `#cheat-close-btn`. This is a shipped, player-visible panel. Use it to reach late-game state as a precondition, never as the behavior under test.
- Keys (focus outside inputs): `W` Watch Mode, `V` cycles renderers, `M` toggles Sector Map once space is unlocked.

Read `features/README.md` for the feature map, then the matching feature file for the recipe.

## Evidence

Default location: `<repo>/.verify-artifacts/<UTC timestamp>/`, which is gitignored. Each run writes `log.txt` (every step, HUD snapshot, and the final `RESULT:` line), numbered PNGs, `errors.json` (page errors and `console.error`, which should be `[]`), and whatever the recipe `save()`s.

Proof standards:

- Drive the player's path: real clicks and keys on the elements above. Do not call game internals. The game's state object lives inside a closure and is unreachable from the page on purpose. `readSave()` reads storage only to observe a side effect.
- Capture the action and the resulting state: a screenshot and HUD snapshot before and after, not only the end screen.
- Prove side effects in a second view: after a purchase or setting change, check the decoded save (`readSave()`), then `page.reload()` and confirm the UI still shows it.
- Treat a non-empty `errors.json` as a failure unless you can explain each entry.
- `RESULT: PASS` only means the steps ran without a throw. Look at the screenshots before claiming that a feature works.

## Cleanup

Every `gl.mjs` run closes its own browser in a `finally`. Its Chromium is a child on a pipe, so it also exits if the node process dies. If you started a run in the background and need to stop it, kill that node PID (`kill <pid>` from `$!`). Never use `pkill chrome` or `pkill node`, because the user's own browser and other sessions run on this machine.

Each run has its own browser context, so there is no save state to reset. Cleanup never deletes `.verify-artifacts/`. Remove old evidence by hand only when the user asks.

## Helpers

- `scripts/gl.mjs`: the harness (`doctor`, `smoke`, `run <steps.mjs>`). Run with no arguments to print usage.
- `scripts/ci-suite.mjs`: declarative suite runner for CI and local verification (`--suite feature-map|e2e-fast|e2e-standard|cdn-three|pr|nightly|all`, `--only id1,id2`, `--out DIR`, `--summary FILE`, `--list`). Always passes `--fail-on-errors`, isolates evidence per check, and writes `report.json` + `summary.md`.
- `scripts/check-map.sh`: lints `features/` (contract H2s, observed/from-code markers, README links). Run it after any map edit; it exits 1 on a violation.
- `scripts/recipes/win-playthrough.mjs`: plays a fresh save to the Kardashev Ascension modal with no cheats, times 19 phase splits in game time, then checks the dismissal persists across a reload. Needs `--fast-clock`. Profiles `standard` (default) and `fast`; `WIN_RECORD=1` appends the run to `speedrun/runs.jsonl`. Use it as the regression check for any balance or progression change. See `features/win-playthrough.md`.
- `scripts/speedrun-report.mjs`: summarizes `speedrun/runs.jsonl` per revision and profile (median, min, and max per split). `--write` refreshes the tables in `speedrun/README.md`.
- `scripts/video/encode-splits.swift` (macOS): turns a `WIN_FRAMES_EVERY=10` capture into an MP4 with a speedrun timer panel.
- `scripts/recipes/save-and-transfer.mjs`: export, bad and tampered imports, wipe, import, reload.
- `scripts/recipes/crank-and-buy.mjs`: the worked example. Fresh save, hold crank to $15, buy a dynamo, Save Now, check the stored save, reload, confirm it is still owned. Copy it as a template for new recipes.

## Gotchas

- Under Playwright `navigator.webdriver` is true, so the game never fetches Three.js from the CDN. It renders 3D with its built-in offline shim, and `#gl-cam-mode` reads `(WebGL2 3D)`. Pass `--cdn-three` to exercise the real-player path, which then reads `(Three.js r170)` after a few seconds and needs network access. Verify 3D changes on both paths.
- A fresh save opens with the tutorial card on step 1, and some gauges are hidden until step 3. Skip it with `#tut-skip-btn` when the tutorial is not under test.
- The tutorial auto-completes once a second world is seeded, for example through the `preset_space` cheat.
- Money and power readouts move every frame. Assert on thresholds or deltas, not exact strings.
- A plant card ignores a second click within 45 ms. Wait between buy clicks.
- Hidden plant cards for far-off tiers lack `.locked`; add `:visible`. Capped plants get `aria-disabled="true"`.
- After a reload in space mode `#crank-btn` is hidden. Wait for `#hud-money`.
- Under `--fast-clock`, time spent clicking costs no game time, and the game's crank limiter (`performance.now()`) refills only through `advance()`. Pace repeated crank clicks with small `advance()` calls.
- Under `--fast-clock`, a reload counts the fake-clock gap since the last autosave as time away, so the "While You Were Away" modal (`#offline-modal`, close with `#offline-close-btn`) can appear.
- The game uses unseeded randomness (weather, events, battles). Assert thresholds and order, never exact amounts or times.
- `hud().tutorialStep` keeps its last text after Skip or an Ark. Use `tutorialShown`.
- Money text uses suffixes K, M, B, T, Qa. Power text also ends in "TW", so do not parse the "T" in "TW" as trillions.
