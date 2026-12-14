# Policy: executive decrees

Two one-click decrees in the Policy tab, each with its own cooldown. Grid Bonds pays an instant cash grant worth about 60 s of steady income and then charges a -15% tariff coupon for 45 s. Conservation cuts citizen power draw by 20% for 30 s and raises approval.

## Sub-features

- `decree-bonds`: `#btn-decree-bonds` ("Grid Bonds"). Grant is `max($50, 60 × safe income rate)`, shown in `#decree-bonds-stat` ("+$1.21K"). Sets a 45 s coupon (-15% tariff) and a 90 s cooldown.
- `decree-appeal`: `#btn-decree-appeal` ("Conservation"). -20% citizen draw for 30 s, +4 approval immediately, +6 to the approval target while live, 75 s cooldown.

## How to get to it (user POV)

- Reach Village (the Policy tab unlocks; see policy-governance.md).
- In the Policy tab, under "Executive Decrees", click "Grid Bonds" or "Conservation".

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`, then Test panel `[data-cheat="preset_village"]`. `[data-cheat="reset_cd"]` clears both decree cooldowns. Say in the report that the Test panel set the precondition.

- **Read the grant.** Open `.tab-btn[data-tab="policy"]`. `#decree-bonds-stat` shows the grant, about "+$1.21K" right after `preset_village`. (observed on d34cc0a)
- **Issue bonds.** Click `#btn-decree-bonds`. `hud().money` rises by the grant. The button becomes disabled with class `active`, `#decree-bonds-stat` reads "90s cd", and `#decree-bonds-sub` reads "Servicing coupon (-15% tariff · 45s left)". (observed on d34cc0a for the stat, sub, and disabled state; money parse not checked, because `hud().money` is "$15.02K" and needs a K/M/B/T-aware parse)
- **Conservation.** Click `#btn-decree-appeal`. It becomes disabled, `#decree-appeal-stat` reads "30s live", and `#decree-appeal-sub` reads "Broadcast live: -20% citizen draw & +6% approval (30s)". After 30 s the stat shows the remaining cooldown ("Ns cd"). (observed on d34cc0a for the live state; the after-30 s text is from code, not run)
- **Persist.** Save Now in System. `readSave().govBondCd` and `govAppealCd` are positive. After reload, `#decree-bonds-stat` still reads "Ns cd". (observed on d34cc0a)

## Gotchas

- Both buttons do nothing before Village and while their cooldown runs.
- The bonds grant uses the lower of steady net revenue and rolling income, so a crank burst does not inflate it.
- The coupon lowers income for 45 s. Issuing bonds right before a revenue measurement skews it.
- HUD money uses suffixes (K, M, B, T). Parse them before you compare amounts.
