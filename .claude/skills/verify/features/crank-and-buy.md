# Crank, earn, and buy generation

The core loop. The player cranks a hand dynamo to make energy, the energy sells for money at the tariff, and the money buys generators that make power on their own. The HUD money, income, and power readouts and the plant "Active: N" counts show the result.

## Sub-features

- `crank-click` cranks once per click on the Crank Dynamo button.
- `crank-hold` auto-repeats the crank while the pointer, Space, or Enter is held.
- `crank-scene` cranks by clicking or holding the valley canvas.
- `buy-plant` buys a generator from the Dispatch tab card list.
- `buy-mode` selects the quantity per click: x1, x10, or Max.
- `plant-service` overhauls a generator with its Service button.

## How to get to it (user POV)

- Click or hold the "Crank Dynamo" button in the console.
- Click or hold anywhere on the valley scene.
- Focus the Crank button and hold Space or Enter.
- In the Dispatch tab, choose a generator card under "Generation Sources".

## Driving it with gl.mjs

Preconditions:

- Fresh save: `hud().money` is `$0.00` and the tutorial is on step 1.

- **Hold crank.** Hold the button. Use `page.mouse.move` to the centre of `#crank-btn`, then `page.mouse.down()`, and poll `hud().money` every 500 ms. The money reaches $15 in about 2 s. The tutorial tag changes to "Step 2 of 4 · First Generator" and the status pill to "Fully Powered". (observed on d34cc0a)
- **Release.** `page.mouse.up()`. The income falls back toward zero. (from code, not run)
- **Buy dynamo.** `page.locator('#plant-btn-dynamo').click()`. `[data-role="owned"]` changes from `Active: 0` to `Active: 1` and the money drops by about $15. (observed on d34cc0a)
- **Buy mode.** Click `[data-buy="10"]` or `[data-buy="max"]` before a card click. The owned count grows by that many units when affordable. (from code, not run)
- **Persist.** Open `.tab-btn[data-tab="system"]` and click `#btn-save-now`. `readSave().plants[0]` is at least 1. After `page.reload()`, `#plant-btn-dynamo [data-role="owned"]` still reads `Active: 1`. (observed on d34cc0a)
- **Proof.** `node gl.mjs run recipes/crank-and-buy.mjs` does all of the above and writes `01-fresh` through `04-after-reload` PNGs and `summary.json`. (observed on d34cc0a)

## Gotchas

- Cranking is token-limited to about 12 per second, so hold duration matters more than click speed.
- A plain `locator.click()` on `#crank-btn` cranks once and does not hold. Use `mouse.down()` for `crank-hold`.
- Locked plants (`.plant-card.locked`) need a bigger settlement. Use a Test panel preset to reach them.
- Card clicks within 45 ms of each other are ignored.
