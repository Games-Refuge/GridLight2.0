# Policy: energy and fiscal policy acts

Nine policy acts that the player enacts into a limited number of council slots. Each act gives a buff with a trade-off, shifts the approval target, and moves stock valuations on the Market tab. Enacting or repealing puts that act on a 6 s cooldown.

## Sub-features

- `act-enact`: the "Enact" button on `#policy-card-<id> .policy-btn` fills a slot.
- `act-repeal`: the same button on an enacted card ("Active ✓") repeals it.
- `act-slots`: `#gov-slots-pill` and `#gov-policies-sub` ("1 slot open" / "All slots active"). When slots are full, other cards read "Full".
- `act-unlock`: each act needs a settlement size (below). Locked cards read "Locked" with the size name as the tag. Cards more than two sizes away are hidden.

| id | Name | Unlock size | Approval |
| --- | --- | --- | --- |
| `pol_rural` | Rural Electrification Grant | Village | +8 |
| `pol_thermal` | Thermal Deregulation | Village | -10 |
| `pol_green` | Feed-In Renewable Subsidy | Town | +10 |
| `pol_zoning` | Industrial Tax Abatement | Town | -4 |
| `pol_insulation` | Strict Building Codes | City | +8 |
| `pol_public_om` | Public Works O&M Corps | Metro Area | +6 |
| `pol_science` | National Science Endowment | Metropolis | +4 |
| `pol_sovereign` | Peak Sovereign Tariff | Megacity | -14 |
| `pol_orbital` | Stellar Frontier Act | Megacity Cluster | +6 |

## How to get to it (user POV)

- Reach Village, open the "Policy" tab, and scroll to "Energy & Fiscal Policy Acts".
- Click "Enact" on an unlocked act. Click "Active ✓" to repeal it.

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`, then Test panel `[data-cheat="preset_village"]` (1 slot) or `preset_megacity` (3 slots). Say in the report that a preset set the precondition.

- **Card list at Village.** `pol_rural` and `pol_thermal` read "Enact". `pol_green`, `pol_zoning`, and `pol_insulation` read "Locked" with tags "Town" or "City". The remaining four have `style.display = "none"`. (observed on d34cc0a)
- **Enact.** Click `#policy-card-pol_rural .policy-btn`. It reads "Wait 6s", the card gets `.enacted`, `#gov-slots-pill` reads "1 / 1 Slot", `#gov-policies-sub` reads "All slots active", `#policy-card-pol_thermal .policy-btn` reads "Full" and is disabled, and `#policy-open-badge` hides. After 6 s the button reads "Active ✓". (observed on d34cc0a)
- **Repeal.** Click "Active ✓". The button reads "Wait 6s" and the slots pill returns to "0 / 1 Slot". (observed on d34cc0a)
- **Persist.** Save Now. `readSave().policies` is `{"pol_rural": true}` while enacted and `{}` after the repeal. (observed on d34cc0a)
- **More slots.** After `preset_megacity` and `reset_cd`, the pill reads "0 / 3 Slots". Eight acts read "Enact" and `pol_orbital` reads "Locked". (observed on d34cc0a)

## Gotchas

- Unlock checks `highestSize`, the peak size this world, not the current population.
- A click on a "Full" card does nothing. A direct call would show the toast "All Policy Slots full — repeal an active Act first.", but the disabled button blocks the click.
- Prestige clears all acts (`policies` becomes `{}`).
- Enacted acts change the Market "Policy" driver (`#market-drv-policy`) and the ticker targets. The ticker each act lifts or lowers shows as a tag on enacted cards (for example "↑ VGLT & VERD").
