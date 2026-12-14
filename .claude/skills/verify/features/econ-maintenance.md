# Plant maintenance and overhaul

Every owned generator wears down over time. Each owned plant card grows a maintenance row: a condition bar, a label such as `Injectors & Oil · 75%`, and a Service or Tune button. A service resets condition to 100% and adds a +8% "fresh tune" boost for 15 s, then starts a 30 s cooldown. "Overhaul All" in the Generation Sources header services every line that needs it in one click. The Maint. Crew switch in Grid Tuning sets how far plants wear on their own.

## Sub-features

- `wear` lowers condition toward a floor set by the crew: Lean 75% (86% with Ultrasonic Condition Sensors), Standard 90% (95% with sensors), Preventive 99.5%. The bar turns `warn` below 92% and `low` below 82%.
- `plant-service` uses `#plant-btn-<id> [data-role="maint-btn"]`. Its label is `Tune · $X` when condition is at least 96% and `Service · $X` below that. During cooldown it reads `Wait Ns` and is disabled. It is also disabled when money is short. The cost is at least $0.50 and scales with the line's average output, price, and the plant's O&M rate.
- `overhaul-all` (`#btn-overhaul-all`) shows once 2 or more plant types are owned. Its label is `Overhaul ($X)` when something is ready, `All Tuned ✓` when nothing needs it, and `Cooling / Low $` when lines need it but are on cooldown or unaffordable (then it is disabled).
- `maint-crew` (`[data-maint]`): Lean costs $0/s and wears to the low floor. Standard pays running O&M and wears 55% slower. Preventive pays 1.85× O&M and holds 99%. `#tune-maint-sub` shows the live O&M cost, for example `99% auto (-$1.96/s)`. O&M is capped at 35% of gross income.
- `drones`: with Autonomous Service Drones ($18M, Metropolis) or the Matrioshka wonder, condition holds at 104% at $0. Only `Tune +8%` stays, and the sub reads `Drones · 104% ($0/s)`.

## How to get to it (user POV)

- Buy any plant. The maintenance row appears inside its card on the Dispatch tab.
- Own two plant types and "Overhaul All" appears beside the ×1/×10/Max buttons.
- The Maint. Crew row in Grid Tuning appears at Village or with 2 plants owned.

## Driving it with gl.mjs

Preconditions:

- Fresh save with the tutorial skipped (one dynamo), or Test panel `preset_village` (dynamo, diesel, and water wheel owned). Run with `--fast-clock`.

- **First plant.** On a fresh save, buy one dynamo. `#plant-btn-dynamo [data-role="maint-row"]` is visible, the label reads `Chains & Brushes · 100%`, and the button reads `Tune · $0.50`. (observed on d34cc0a)
- **Wear under Lean.** After `preset_village`, click `[data-maint="lean"]` and `advance(60)`. The labels read `Chains & Brushes · 86%`, `Injectors & Oil · 75%`, and `Flume & Axle · 88%`, each with a `Service · $X` button. `#btn-overhaul-all` reads `Overhaul ($14.39)`. (observed on d34cc0a)
- **Service one line.** Click `#plant-btn-diesel [data-role="maint-btn"]`. The label reads `Injectors & Oil 100% · +8% (15s)`, the button reads `Wait 30s`, and `#dispatch-log` logs `Diesel injectors decoked & crankcase oil changed. (+8% tune 15s) (-$6.64)`. (observed on d34cc0a)
- **Overhaul all.** Click `#btn-overhaul-all`. The log reads `Maintenance sweep: 2 lines overhauled (+8% tune 15s) (-$7.75).`, the button reads `All Tuned ✓`, and every card shows `Wait 30s`. (observed on d34cc0a)
- **Crew labels.** Lean shows `$0/s · paid manual service`. Preventive shows `99% auto (-$N/s)`. (observed on d34cc0a)
- **Drones.** Buy Autonomous Service Drones after `preset_megacity`. Labels read `Drones · 104% trim`, and the button is free. (from code, not run)

## Gotchas

- The service button stops the card's click from bubbling, so clicking it never buys a plant.
- Under Standard crew, plants hold about 90% with no clicks. Manual service is optional, a +8% boost rather than a requirement.
- The Fill Bat & Tune cheat (`fill_bat`) also resets condition and tune. Do not use it as a precondition when service is under test.
- Rain washes the Solar Farm and restores its condition without a service.
