# Policy: council charter, approval, and regime

The Policy tab holds the municipal government. Before the settlement has ever reached a Village it shows a locked "Unincorporated Hamlet" card. From then on it shows the civic charter name, the policy slot count, a Public Approval meter with its drivers, and three Governing Regime cards. Picking a regime trades tariff, approval, growth, and lab rate, and starts a reform cooldown.

## Sub-features

- `gov-locked` shows `#gov-locked-box` ("Unincorporated Hamlet") until the settlement first reaches Village.
- `gov-charter` names the council after the highest size reached (`#gov-charter-name`, for example "Village Parish Council", "National Grid Directorate") and shows `#gov-slots-pill` ("0 / 1 Slot").
- `gov-approval` shows `#gov-approval-val` ("77% · Steady"), the `#gov-approval-fill` bar, the tariff and demand-pull modifier `#gov-approval-fx`, the target breakdown `#gov-approval-drivers`, and the next-slot hint `#gov-next-slot-hint`.
- `gov-regime` switches between `[data-regime="welfare|market|technate"]` (Civic Welfare, Free Market, Technate).
- `policy-badge` shows the open slot count on the Policy tab button (`#policy-open-badge`).

## How to get to it (user POV)

- Grow the settlement to a Village (50 people). The dispatch log prints "Municipal Council & Valley Energy Exchange chartered (Policy & Market tabs)." The unlock keys on the highest size ever reached this world, so a later population drop does not re-lock it.
- Open the "Policy" tab and click a regime card.

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`.
- For the unlocked view, open the Test panel (`#btn-cheat-toggle`), click `[data-cheat="preset_village"]`, then `#cheat-close-btn`. Say in the report that a preset set the precondition.

- **Locked state.** On a fresh save, click `.tab-btn[data-tab="policy"]`. `#gov-locked-box` is visible, `#gov-active-wrap` is hidden, and `#policy-open-badge` is hidden. (observed on d34cc0a)
- **Charter.** After `preset_village`, open the Policy tab. `#gov-locked-box` is hidden, `#gov-charter-name` reads "Village Parish Council", `#gov-slots-pill` reads "0 / 1 Slot", `#gov-approval-val` reads about "77% · Steady", and `#policy-open-badge` shows "1". (observed on d34cc0a)
- **Approval drivers.** `#gov-approval-drivers` reads "Target N% (Base 68% · Grid … · Tariff … · Regime … · Acts …)". Grid is +12 when fully powered, +5 on battery, and down to -34 in a brownout. Regime is +10 for Welfare, -10 for Free Market, 0 for Technate. Each tariff step costs -4. Approval eases toward the target with an 8 s time constant. (observed on d34cc0a for the text; the deltas are from code, not run)
- **Switch regime.** Click `[data-regime="market"]`. It gains `.active`, the other two cards become disabled, and `#gov-regime-tag` reads "Reform cooldown · 8s". After 8 s the tag returns to "Active mandate · 15s cd" and the cards re-enable. (observed on d34cc0a)
- **Persist.** In System click `#btn-save-now`. `readSave().govRegime` is `"market"`. After `page.reload()`, `[data-regime="market"]` still has `.active`. (observed on d34cc0a)
- **Charter grows.** After `preset_megacity`, `#gov-charter-name` reads "National Grid Directorate" and `#gov-slots-pill` reads "0 / 3 Slots". (observed on d34cc0a)
- **Proof.** Probe steps: `scratchpad/agent-pml/policy.mjs` (not yet a recipe). Screenshots `01-policy-locked` through `05-policy-megacity`.

## Gotchas

- The idle tag "Active mandate · 15s cd" is wrong. The code sets an 8 s reform cooldown (`state.govRegimeCd = 8.0`) and the live tag counts down from 8.
- The static markup hint says slots scale at "Village (1), City (2), National (3), Planetary (4)". The live hint replaces it. The code gives 1 slot below City, 2 from City, 3 from Megacity, 4 from Continental City, and +1 with the `rd_econ_3` R&D keystone.
- Clicking the regime that is already active does nothing.
- Prestige resets the regime to Civic Welfare and re-locks the tab, because a new world starts as a Hamlet.
- `preset_village` lets population keep growing, so `highestSize` can reach Town (2) within seconds. Do not assert on locked Town-tier acts right after a long wait.
