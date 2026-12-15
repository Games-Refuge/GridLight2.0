# Grid gauges, tariff, and telemetry

The panel under the Crank button shows the grid's health. The status pill says whether the city is fully powered, on battery, or in brownout. A supply-versus-demand meter and a battery meter sit under it. Two telemetry strips follow: tariff, sunlight, and wind, then frequency, power factor, and load. The tariff "−" and "+" buttons trade sale price against how fast people move in.

## Sub-features

- `status-pill` reads `Fully Powered`, `On Battery`, or `Brownout · N%` (N is the unserved share).
- `supply-meter` shows `#meter-supply-text` as `<supply> / <demand>` with a fill and a demand marker.
- `battery-meter` shows `#meter-battery-text` as `<stored> (<secs>s / <capacity>)`. With the Synchronous Grid Inertia upgrade, `#momentum-tag` adds `· Inertia +N%`.
- `tariff-step` moves the tariff with `#btn-tariff-down` / `#btn-tariff-up`. Steps run from -3 to +4, and each step is 10% of the base price. A step sets a 1.5 s cooldown that disables both buttons. Civic demand pull is `tariffFactor^-0.65`, shown in `#tel-demand-mod` as `N% pull`.
- `telemetry-main` shows `#tel-price` (the effective $/kWh, including Peak Pricing), `#tel-sun`, and `#tel-wind`.
- `telemetry-elec` shows `#tel-freq` with `#tel-freq-tag` (`sync`, `drift`, `sag`, `dead bus`, or `+10% sine` with Grid-Forming Inverters), `#tel-pf` with `#tel-loss-tag` (I²R loss), and `#tel-load-mult` with `#tel-load-phase` (see econ-weather-daynight.md).

## How to get to it (user POV)

- The status pill and supply meter show from the first frame.
- The battery meter and both telemetry strips stay hidden during tutorial steps 1 and 2. They appear at step 3 or when the player skips the tutorial.
- The tariff buttons sit in the Tariff cell of the first telemetry strip. They have no size gate.
- In the landscape mobile layout (`max-width: 960px` and `max-height: 520px`), `#elec-telemetry-strip` is always hidden.

## Driving it with gl.mjs

Preconditions:

- Fresh save. Click `#tut-skip-btn` so the strips show.

- **Gauges after skip.** Click `#tut-skip-btn`. `#battery-meter-group`, `#main-telemetry-strip`, and `#elec-telemetry-strip` change from hidden to visible. With no plants, `#tel-freq` reads `0.00 Hz` and the tag reads `dead bus`. (observed on d34cc0a)
- **Raise tariff.** Click `#btn-tariff-up`. `#tel-price` changes from `$1.00/kWh` to `$1.10/kWh` and `#tel-demand-mod` from `100% pull` to `94% pull`. Both buttons are disabled, then re-enabled about 1.5 s later. (observed on d34cc0a)
- **Tariff cap.** Click `+` again, waiting at least 1.6 s between clicks, until the price reads `$1.40/kWh` and the pull reads `80% pull`. `#btn-tariff-up` then stays disabled. (observed on d34cc0a)
- **Lower tariff.** Click `#btn-tariff-down` repeatedly, waiting 1.6 s between clicks. The pull rises above 100%, for example `116% pull` at `$0.80/kWh`. Each step logs `Tariff lowered (N% base) · Civic demand pull M%.` in `#dispatch-log`. The decoded save has `tariffStep: -3` at the floor. (observed on d34cc0a)
- **Status pill.** After a hold-crank on a fresh save, stop cranking. The population that grew on crank power exceeds the dynamo supply, so `#status-pill` reads `Brownout · 74%`. (observed on d34cc0a)
- **Capacitor effect on PF.** See econ-grid-tuning.md. At Megacity, `#tel-pf` reads `0.83 PF` and `#tel-loss-tag` reads `-12.2% I²R` with 0 capacitor stages. (observed on d34cc0a)

## Gotchas

- Tariff clicks during the 1.5 s cooldown are dropped, because the buttons are disabled. Wait at least 1.6 s between clicks or the step count drifts.
- `#tel-price` is the effective price. Peak Pricing multiplies it (×7 by default), and the Coin-Slot Meters, Free Market, and similar bonuses change it. Assert on the direction of change, not on `$1.00 × factor`.
- A higher tariff lowers demand pull. Under a Council it also lowers approval by 4 points per step.
- `hud().tutorialStep` still returns the old tutorial text after a skip, because the card is hidden, not cleared. Use `hud().tutorialShown`.
