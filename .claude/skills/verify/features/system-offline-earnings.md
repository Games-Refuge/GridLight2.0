# Offline earnings

When a save loads after 10 s or more away, the game simulates the gap (capped at 7 days) at an offline rate of 25%, or 100% with the `auto_offline` upgrade, and shows the "While You Were Away" modal (`#offline-modal`) with the time away, rate, energy, and revenue. "Collect & Resume" closes it.

## Sub-features

- `offline-calc` measures the gap from the later of `savedAt` and the signed storage clock to `Date.now()`, then settles money, energy, population, and space for that gap.
- `offline-modal` opens (`#offline-modal.open`) only when the gap is at least 10 s and the grid produced something: energy or revenue earned, or an average supply above zero. It fills `#offline-time-text` ("Your grid ran while you were away for <duration> (capped at 7 days)."), `#offline-rate-val`, `#offline-energy-val`, and `#offline-money-val` ("+<money>").
- `offline-collect` closes it from `#offline-close-btn` ("Collect & Resume"). The money is already added before the modal shows.
- Import and wipe never run the offline step.

## How to get to it (user POV)

- Play until something generates power, close the tab, and come back later.

## Driving it with gl.mjs

Preconditions:

- A save that generates power: apply `preset_village` from the Test panel and wait about 1 s.

The player-faithful way is to close the tab and reopen it later in the same browser profile. Playwright's clock stands in for the wait. Do not install the clock on the page that is already running: its next frame would simulate the jump in-page instead of through the load path.

```js
export default async function ({ page, context, log }) {
  const url = page.url();
  // ... preset_village, then System tab → #btn-save-now
  await page.close();                                                   // pagehide saves too
  await context.clock.install({ time: Date.now() + 2 * 3600 * 1000 });  // 2 h later
  const p2 = await context.newPage();                                  // same localStorage
  await p2.goto(url);
  await p2.locator('#hud-money').waitFor();
  // #offline-modal has class "open"
}
```

Errors on `p2` are not in the harness's `errors.json`; attach your own `pageerror` and `console` listeners to it.

- **Two hours away.** After `preset_village` and Save Now ($15.10K, Village), reopen 2 h later. `#offline-modal` has `open`, `#offline-title` reads "While You Were Away", `#offline-time-text` reads "Your grid ran while you were away for 2h 0m (capped at 7 days).", `#offline-rate-val` reads "25%", `#offline-energy-val` "69.1 MWh", `#offline-money-val` "+$74.75K", and `#hud-money` already reads "$89.97K". No page errors. (observed on d34cc0a)
- **Collect.** Click `#offline-close-btn`: the modal loses `open`. (observed on d34cc0a)
- **Nothing produced.** Reopen a fresh, never-played save 2 h later: no modal (`#offline-money-val` keeps "+$0.00"). (observed on d34cc0a)
- **Short gap.** `page.reload()` a few seconds after saving: no modal. `recipes/save-and-transfer.mjs` asserts this on its final reload. (observed on d34cc0a)
- **Full rate.** With the `auto_offline` upgrade, `#offline-rate-val` reads "100%". (from code, not run)

## Gotchas

- The monotonic save clock means turning the clock back does nothing; only time after the last save counts.
- The modal is a backdrop over the whole page. Close it before clicking anything else.
- An offline step can award medals, finish a challenge, and change size, so toasts may queue behind the modal.
