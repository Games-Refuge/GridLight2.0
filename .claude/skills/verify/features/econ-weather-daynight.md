# Weather and the day/night cycle

The valley runs a 24-hour clock (`#hud-clock`, `Day N · HH:MM`). One game day lasts about 5 real minutes. Sunlight follows the clock, so Solar Farms make nothing at night. Weather fronts rotate every 65–95 s once the settlement reaches Village, scaling solar, wind, hydro, and demand. From City size, demand follows a daily "duck curve" that peaks at dusk. The player sees all of this in the HUD weather pill and the telemetry strips.

## Sub-features

- `clock` advances `#hud-clock`. 30 s of game time moved it about 2 h 24 min (14:33 to 16:57).
- `sunlight`: `#tel-sun` reads 0% at night and 100% at noon. Night with solar-heavy generation puts the grid on battery.
- `weather-pill`: `#hud-weather` (class `show`) appears once the settlement has reached Village. `#hud-weather-name` shows the front and `#hud-weather-fx` its badge. Each change logs the front's dispatch line.

| Front | From | Badge |
| --- | --- | --- |
| Clear Valley | start | (none, "Nominal") |
| Valley Rain | Village | +35% Hydro · -35% Sun (also washes Solar Farms) |
| Ridge Gale | Village | +30% Wind · -15% Sun |
| High-Pressure Calm | Town | -40% Wind · +10% Sun |
| Summer Heatwave | City | +14% AC Load · +15% Sun |

- `load-curve`: `#tel-load-mult` and `#tel-load-phase`. Below City the phase is `flat` at 100%. From City it is `night lull`, `am ramp`, `midday`, or `dusk peak` (about 17:30–21:30). With Smart EV & Time-of-Use Grid the midday phase reads `EV midday`, dusk reads `TOU shaved`, and the swing is damped to 35%. Overrides: `incident`, `contract`, `conserve` (Council appeal), `mesa night` (Mesa biome), and `AC surge` (heatwave).
- `wind`: `#tel-wind` reads wind speed × the weather wind factor, capped at 135%.

## How to get to it (user POV)

- Always on screen: the HUD clock, plus the Sunlight and Wind cells once the tutorial passes step 2.
- The weather pill appears in the HUD once the settlement has reached Village.

## Driving it with gl.mjs

Preconditions:

- Test panel `preset_megacity` (City or larger, so the load curve runs). Use `[data-cheat="toggle_day"]` to jump between noon and evening. Run with `--fast-clock`.

- **Night.** `toggle_day` from daytime sets the clock to about 20:48. `#tel-sun` reads `0%`, `#status-pill` reads `On Battery`, and with Smart TOU bought the phase reads `TOU shaved` at `105%`. (observed on d34cc0a)
- **Noon.** `toggle_day` again sets about 12:09. `#tel-sun` reads `100%` and the phase reads `EV midday` at `97%`. (observed on d34cc0a)
- **Weather rotation.** `advance(30)` four times. `#hud-weather` changed from `Clear Valley` to `Ridge Gale · +30% Wind · -15% Sun` within 60 s. The log printed `Strong ridge gale sweeping the turbines (+30% Wind, -15% Solar).` (observed on d34cc0a)
- **Pill gate.** On a fresh Hamlet the pill is hidden. After `preset_village` it is visible. (observed on d34cc0a)

## Gotchas

- Weather and phase are random or time-driven. Assert on the set of allowed values, not on one string.
- Population growth targets average supply, not the instant value, so a dark night does not shrink the city. It does cost income and can trip contracts, interties, and incident response A.
- `toggle_day` is a Test-panel shortcut. Say so when you use it.
