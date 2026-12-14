# Challenge runs

The System tab's "Operator Challenge Runs" section offers three optional scenarios from `CHALLENGE_MODES`. Starting one resets the active frontier world under harder rules; reaching the goal grants a permanent reward. Sister worlds, seeds, perks, medals, theme, renderer, and space progress are kept. `#challenges-won-badge` counts wins.

## Sub-features

- `chal-list` renders one card per mode in `#challenges-list`, id `#challenge-card-<id>`, with a tag (`[data-role="tag"]`) and a button (`[data-role="btn"]`):
  - `chal_eclipse` "Perpetual Eclipse": Solar output -75%, goal Metropolis (size 5).
  - `chal_gridlock` "Zero-Buffer Ironman": battery capped at 5 s, wear ×1.75, goal Megacity (size 6).
  - `chal_volatile` "Hyper-Volatile Exchange": plant cost ×1.25, stock swings ×1.8, crises 2×, goal City (size 3) and $250K.
- `chal-start` needs two clicks within 4.2 s: "Start" (or "Replay" once won) arms "Reset World?", the second click starts the run.
- `chal-active` marks the card `active` with tag "Active Run" and button "Abort", and shows the HUD pill `#hud-challenge-pill` ("🏆 <name>"). Clicking the pill opens System and scrolls to the section.
- `chal-abort` needs two clicks: "Abort" arms "Confirm Abort?". Aborting restores normal rules but keeps the reset world.
- `chal-win` happens when `highestSize` reaches the goal (and money, for Volatile). The card gets `won`, tag "Completed ✓", button "Replay"; the badge reads "<n> / 3 Won"; the toast reads "🏆 Challenge Won: <name>!". Winning Eclipse while the theme is Classic switches it to Obsidian.

## How to get to it (user POV)

- System tab → "Challenges" chip, or the "⚙️ Settings & Challenges" button on the space Planets tab, or the HUD challenge pill during a run.

## Driving it with gl.mjs

Preconditions:

- Fresh save, tutorial skipped, System tab open, `[data-sys-jump="challenges-section"]` clicked.

- **List.** `#challenges-won-badge` reads "0 / 3 Won"; three cards, each tag "Scenario" and button "Start". (observed on d34cc0a)
- **Arm and time out.** Click `#challenge-card-chal_volatile [data-role="btn"]` once: it reads "Reset World?" and the others still read "Start". After 4.5 s it reads "Start" again. (observed on d34cc0a)
- **Start.** Click it twice. `hud().money` is `$0.00` (the $10K from `cash_10k` is gone), `activeTab` switches to `grid`, `readSave().activeChallenge` is `chal_volatile`, `#hud-challenge-pill` has `show` and reads "🏆 Hyper-Volatile Exchange", the toast reads "🏆 Started Challenge: Hyper-Volatile Exchange!", and the dispatch log ends with "> CHALLENGE STARTED: Hyper-Volatile Exchange — …". The tutorial card does not return. (observed on d34cc0a)
- **Pill.** Click `#hud-challenge-pill`: `activeTab` is `system`, the card has class `active`, tag "Active Run", button "Abort". (observed on d34cc0a)
- **Abort.** Click the button: "Confirm Abort?". Click again: `readSave().activeChallenge` is `''`, the toast reads "Aborted Hyper-Volatile Exchange.", the pill loses `show`, and money stays at the reset value. (observed on d34cc0a)
- **Win (Test panel).** Click `[data-cheat="win_challenge"]`. With no run active it wins the first unwon mode: badge "1 / 3 Won", Eclipse card `won` / "Completed ✓" / "Replay", toast "🛠️ Completed Challenge: Perpetual Eclipse (1/3 won)!", `body[data-theme]` becomes `obsidian`, `readSave().challengesWon` is `{ chal_eclipse: true }`. Three more clicks reach "3 / 3 Won"; with all won it re-completes Eclipse. The badge survives a reload. (observed on d34cc0a)
- **Win (real goal).** Reaching the goal size during a run toasts "🏆 Challenge Won: <name>!" and logs "CHALLENGE CONQUERED: …". (from code, not run: it needs a full run to City or larger)

## Gotchas

- `win_challenge` is a Test panel shortcut and shows the 🛠️ toast, not the 🏆 one. Use it to prove the won-state UI, not the goal check.
- Starting a run in space mode returns the view to the planet.
- The won count also appears in the victory modal (`#vic-badges-val`).
