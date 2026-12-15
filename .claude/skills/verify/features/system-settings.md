# System tab settings

The System tab (`.tab-btn[data-tab="system"]`, pane `#tab-system`) holds the player's settings and records. A submenu at the top jumps to six sections: Display & 3D, Automation, Telemetry, Challenges, Stats, and Save & Data. The renderer, theme, and reduced-motion choices are saved with the game.

## Sub-features

- `sys-submenu` scrolls `.console-body` to a section from `#system-submenu-nav [data-sys-jump="<section id>"]`: `display-settings-section` ("Display & 3D"), `automation-controls-section` ("Automation"), `telemetry-chart-section` ("Telemetry"), `challenges-section` ("Challenges"), `stats-settings-section` ("Stats"), `save-settings-section` ("Save & Data").
- `sys-renderer` sets the renderer from `#tab-system [data-render-mode="2d|optA|optB"]` ("2D", "3D Space", "Full 3D"). `#sys-render-desc` describes the active mode. See `views-and-renderers.md`.
- `sys-theme` sets the console theme from `[data-ui-theme="classic|obsidian|cobalt"]`. It sets `body[data-theme]`, swaps the CSS colour variables, and updates `#sys-theme-desc`.
- `sys-watch` toggles Watch Mode from the `#opt-watch-toggle` checkbox. See `system-shortcuts-watch-mode.md`.
- `sys-reduced-motion` stores `reducedMotionUser` from the `#opt-reduced-motion` checkbox. Section jumps then scroll without smooth animation.
- `sys-cheat` toggles the Test panel from `#btn-system-cheat` ("🛠️ Toggle Playtest Cheat Deck (Shift+D)"). See `system-test-panel.md`.
- `sys-automation` lists three automation toggles in `#automation-toggles` with a count in `#auto-status-badge`: Lightning Rods (`auto_rods`, Metro Area), Grid Operator (`auto_plants`, Metropolis), Planning Office (`auto_upgrades`, Megacity). A locked one shows its requirement tag; an owned one shows a checkbox.
- `sys-telemetry` draws a 48-sample chart `#telemetry-svg` with four series. `[data-tel-mode="all|grid|econ"]` ("All", "Grid", "Market") picks which show.
- `sys-stats` fills `#stats-grid` with nine boxes (population, demand per person, supply, energy, revenue, exchange, cranks, plants and upgrades, time).
- `sys-challenges`: see `system-challenges.md`. `sys-save`: see `save-and-transfer.md`.

## How to get to it (user POV)

- Click the System tab or the header "⚙️ Sys" button, then a submenu chip.

## Driving it with gl.mjs

Preconditions:

- Fresh save, tutorial skipped, System tab open.

- **Submenu.** The six chips read "Display & 3D", "Automation", "Telemetry", "Challenges", "Stats", "Save & Data". Click `[data-sys-jump="challenges-section"]` and wait about 900 ms for the smooth scroll: the section's top is within 1 px of `.console-body`'s top. "Save & Data" is the last section, so it scrolls only as far as the body allows. (observed on d34cc0a)
- **Renderer.** Click `#tab-system [data-render-mode="optB"]`. `body[data-render-mode]` is `optB`, the matching button is `active` in all three sets (HUD bar, Test panel, System), `#sys-render-desc` reads "Full 3D (Opt B): Three.js 3D Diorama Valley + 3D Space Orrery", and `readSave().renderMode` is `optB`. optA reads "3D Space (Opt A): 2D Painterly Planet Valley + Three.js 3D Space Orrery"; 2d reads "2D: Classic painterly canvas for Planet Valley & Sector Map". (observed on d34cc0a)
- **Theme.** Click `[data-ui-theme="cobalt"]`. `body[data-theme]` is `cobalt`, `#sys-theme-desc` reads "Cobalt: Deep substation navy-blue & crisp telemetry accents", and `readSave().uiTheme` is `cobalt`. After about 1.5 s the computed `--amber-warm` is `hsl(196, 78%, 50%)` and the active segment buttons are blue. Obsidian reads "Obsidian: High-contrast pitch black & amber night-shift console". (observed on d34cc0a)
- **Reduced motion.** `page.locator('#opt-reduced-motion').check()`. `readSave().reducedMotionUser` is true at once, and after `page.reload()` the box is still checked. (observed on d34cc0a)
- **Theme after reload.** After `page.reload()`, `body[data-theme]` keeps the last theme. (observed on d34cc0a)
- **Automation, fresh save.** `#auto-status-badge` reads "0 / 3 Unlocked" and the three rows read "Lightning Rods … METRO AREA (60,000)", "Grid Operator … METROPOLIS (750,000)", "Planning Office … MEGACITY (10M)". (observed on d34cc0a) With an automation upgrade owned the badge reads "<n> / 3 Active" and the row has a checkbox that sets `autoRodsEnabled`, `autoPlantEnabled`, or `autoUpgradeEnabled`. (from code, not run)
- **Telemetry chart.** The legend reads "Supply: 0 W", "Net: +$0.00/s", "Civic: 75%", "Exch Idx: $100.0" on a fresh save (the last one reads "Swarm: <n> TW" once space unlocks). Clicking a `[data-tel-mode]` chip makes it `active`; the hidden series keep their points but get `style.display = 'none'` (Grid hides income and market, Market hides supply and approval). (chip and legend observed on d34cc0a; series hiding from code, not run)
- **Stats.** `#stats-grid .stat-box` has nine boxes; on a fresh save the first reads "Population (Current / Peak) 8 / 8" and "Plants & Upgrades Owned" reads "0 plants · 0/103 upg". (observed on d34cc0a)
- **Cheat button.** Click `#btn-system-cheat`: `#cheat-panel` gets `open`. Click again: it closes. (observed on d34cc0a)

## Gotchas

- Themes animate. A screenshot taken right after the click shows a mix of old and new colours; wait about 1 s.
- The static badge text in the HTML is "0 / 3 Online", but the game replaces it with "0 / 3 Unlocked" as soon as the tab renders. Assert on the runtime text.
- A wipe resets theme, renderer, and reduced motion, because they live in the save.
- Each renderer click also shows a toast and, if the URL hash is a renderer hash, clears the hash.
