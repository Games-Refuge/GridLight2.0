# Ladder: settlement growth ladder

A read-only list of the eleven settlement sizes, with the population each needs and what it unlocks. Rows the world has reached get `.reached` and a "Reached <time>" stamp. The current size gets `.current`.

## Sub-features

- `ladder-rows`: `#ladder-list .ladder-row` (11 rows), each with `.ladder-name`, `.ladder-unlock` ("Unlocks: …"), the population needed, and `[data-role="time"]`.

| Size | Population | Unlocks |
| --- | --- | --- |
| Hamlet | Start (8 people) | Bicycle Dynamo, Diesel Generator |
| Village | 50 | Water Wheel (also Policy and Market tabs) |
| Town | 500 | Wind Turbine |
| City | 6,000 | Solar Farm |
| Metro Area | 60,000 | Hydro Dam |
| Metropolis | 750,000 | Geothermal Plant |
| Megacity | 10M | Nuclear Reactor |
| Megacity Cluster | 150M | Fusion Tokamak |
| Megalopolis | 2B | Orbital Solar Array |
| Continental City | 40B | Dyson Swarm Segment |
| Ecumenopolis | 500B | Prestige: seed a new world |

## How to get to it (user POV)

- Open the "Ladder" tab (planet view) and scroll to "Settlement Growth Ladder".

## Driving it with gl.mjs

Preconditions:

- Fresh save with `#tut-skip-btn` clicked, or a Test panel preset for the reached rows.

- **Fresh.** Click `.tab-btn[data-tab="ladder"]`. There are 11 rows. Row 0 is `ladder-row reached current` with "Start". The other rows read "Unreached". (observed on d34cc0a)
- **After a preset.** After `preset_ecumeno`, all rows have `.reached` and the Ecumenopolis row has `.current`. (observed on d34cc0a)

## Gotchas

- `.reached` follows the highest size this world, while `.current` follows the live population, so they can differ after a brownout shrinks the city.
- Presets stamp every reached row "Reached 0s".
- Prestige resets the ladder to Hamlet.
