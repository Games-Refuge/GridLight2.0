# Console tabs

The console under the gauges has tabs that switch the panel below them. The planet set is Dispatch, Policy, Market, Ladder, and System. Space mode swaps in the Sector, Swarm, and Planets tabs and hides the planet-only ones. Badges on a tab show pending items.

## Sub-features

- `tabs-planet` switches between `grid` (labelled "Dispatch"), `policy`, `market`, `ladder`, and `system`.
- `tabs-space` switches between `space-sector`, `space-swarm`, and `space-planets`, which show only in space mode (`body.space-mode`). `policy` and `market` show in both modes. `grid`, `ladder`, and `system` carry `planet-only`.
- `tabs-badges` shows counts on the tabs: `#upg-count-badge` (Dispatch), `#policy-open-badge`, `#market-tab-badge`, `#prestige-ready-badge` (Ladder), `#space-event-badge` (Sector), `#space-swarm-badge` (Swarm).
- `tabs-header-sys` toggles the System tab from the header "⚙️ Sys" button (`#btn-header-system`). A second click returns to `space-sector` in space mode, `space-planets` while inspecting a sister world, and `grid` otherwise.
- `tabs-space-settings` opens the System tab from "⚙️ Settings & Challenges" (`#btn-space-open-system`) on the Planets tab.

## How to get to it (user POV)

- Click a tab label under the power gauges.
- Click "Sys" in the console header.
- In space mode, use Planets, then "Settings & Challenges".

## Driving it with gl.mjs

Preconditions:

- Fresh save, tutorial skipped (`#tut-skip-btn`).

- **Switch.** For each planet name, `page.locator('.tab-btn[data-tab="<name>"]').click()`. `hud().activeTab` equals the name, `#tab-<name>` is visible, and `document.body.dataset.activeTab` equals the name. All five pass. (observed on d34cc0a)
- **Labels.** The tab texts read "Dispatch 0", "Policy 1", "Market +0%", "Ladder Ready", "System", because the badge text is inside the button. On a fresh save every badge is hidden (computed `display: none`). (observed on d34cc0a)
- **Header shortcut.** From `grid`, click `#btn-header-system`: `activeTab` is `system` and the button has class `active`. Click it again: `activeTab` is `grid` and `active` is gone. (observed on d34cc0a)
- **Space tabs.** Open `#btn-cheat-toggle`, click `[data-cheat="preset_space"]`, then `#cheat-close-btn`. The preset opens the Sector Map itself: `bodyClass` contains `space-mode` and `activeTab` is `space-sector`. Visible tabs are `space-sector`, `space-swarm`, `policy`, `market`, `space-planets`. Each of those switches and shows its pane. (observed on d34cc0a)
- **System in space mode.** Click `#btn-header-system`. `activeTab` is `system` and `#tab-system` is visible even though its tab button is hidden. Click it again: back to `space-sector`. On the Planets tab, `#btn-space-open-system` also opens `system`. (observed on d34cc0a)
- **Proof.** Take a screenshot per tab.

## Gotchas

- `body.space-mode` hides `.planet-only` tabs. A missing Dispatch, Ladder, or System tab in space mode is expected.
- Switching tabs scrolls `.console-body` back to the top.
- On a phone-sized viewport, opening Policy, Market, Ladder, or System collapses the gauges (see `system-mobile-layout.md`). On desktop the same `mob-gauges-collapsed` class is added to `body` but has no CSS effect, so ignore it in `hud().bodyClass`.
