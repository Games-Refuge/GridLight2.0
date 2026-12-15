# Market: Valley Energy Exchange

The Market tab is a small stock exchange with four energy equities (VGLT, VERD, PYRO, ASTR). Prices drift toward targets set by grid reliability, policy, and revenue growth. The player buys with a fraction of cash, up to a per-ticker seat limit. Each buy locks the position for 12 s. Held positions pay dividends while the grid is powered. A 1.5% fee applies on both buy and sell.

## Sub-features

- `market-locked` shows `#market-locked-box` ("Exchange Unchartered") until the settlement first reaches Village.
- `market-summary` shows the seat limit per ticker in `#market-seat-pill` ("Seat: $2.75K/ticker"), the fee note `#market-fee-note` ("(1.5% fee · 12s hold)"), and `#market-port-val`, `#market-open-pnl`, `#market-div-rate`.
- `market-drivers` shows the macro pills `#market-drv-power`, `#market-drv-policy`, `#market-drv-gain`.
- `stock-buy`: `#stock-card-<TICKER> [data-role="buy-btn"]` ("Buy $2.75K"; "Seat Full" when the cost basis reaches the seat limit).
- `stock-sell`: `#stock-card-<TICKER> [data-role="sell-btn"]` ("Hold 12s" during the lock, then "Sell 25%", "Sell 50%", or "Sell All").
- `order-frac`: `[data-stk-frac="0.25|0.5|1"]` (25%, 50%, Max) sets the share of cash per buy and the share of the position per sell.
- `sell-all`: `#btn-market-sell-all` liquidates every unlocked position.
- `dividends`: `#market-div-rate` ("+$2.35/s"). It reads "Outage ($0/s)" in a brownout while positions are held.
- `market-badge`: `#market-tab-badge` ("+45%") shows on the tab button when open P&L is at least +8%.

Tickers: VGLT Valley Grid Trust (Utility), VERD Verdant Renewables (Clean), PYRO Basalt & Thermal (Baseload), ASTR Aetheris Orbital (Frontier).

## How to get to it (user POV)

- Grow the settlement to a Village (50 people). The Market and Policy tabs unlock together.
- Open the "Market" tab, choose 25% / 50% / Max, and click Buy on a ticker. Wait out the 12 s hold, then click Sell or "Sell All".

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`, then Test panel `[data-cheat="preset_village"]` ($15K cash). `[data-cheat="mkt_bull"]` raises quotes by 35% and clears holds. `[data-cheat="reset_cd"]` clears holds. Say in the report that the Test panel set the precondition.

- **Locked state.** On a fresh save, open `.tab-btn[data-tab="market"]`. `#market-locked-box` is visible and `#market-active-wrap` is hidden. (observed on d34cc0a)
- **Open exchange.** After `preset_village`, the wrap is visible. The seat pill reads "Seat: $2.75K/ticker". Each card shows a price near $100, "0 sh · Div 2.7%/m" (VGLT), an enabled "Buy $2.75K", and a disabled "Sell". `#btn-market-sell-all` is hidden. (observed on d34cc0a)
- **Order fraction.** Click `[data-stk-frac="0.25"]`. It gets `.active`. (observed on d34cc0a)
- **Buy.** Click `#stock-card-VGLT [data-role="buy-btn"]`. Money drops by the spend (25% of cash, capped at the seat limit: $15.03K → $12.25K). Pos reads "27.1 sh · $2.71K (-2.6%)", where the fee shows as an immediate loss. The sell button reads "Hold 12s" (disabled). Buy now offers only the leftover seat room. `#btn-market-sell-all` appears as a disabled "Holding...". (observed on d34cc0a)
- **Persist.** Save Now. `readSave().stockShares`, `stockCost`, and `stockCd` hold the position, and `stockOrderFrac` is the chosen fraction. (observed on d34cc0a)
- **Unlock.** After 12 s the sell button reads "Sell All" (at Max) and `#btn-market-sell-all` is enabled. (observed on d34cc0a)
- **Sell.** After `mkt_bull`, click `#stock-card-VGLT [data-role="sell-btn"]`. Money rises ($10.10K → $14.30K) and pos resets to "0 sh". `#market-tab-badge` showed "+45%" before the sale. (observed on d34cc0a)
- **Sell All.** Click `#btn-market-sell-all`. Every unlocked position is sold ($14.30K → $18.29K), `#market-port-val` reads "$0.00", and the button hides. `readSave().stockShares` is `[0,0,0,0]` and `stockRealizedPnL` is positive. (observed on d34cc0a)
- **Proof.** Probe steps: `scratchpad/agent-pml/market.mjs`. Screenshots `01-market-locked` through `04-market-sold`.

## Gotchas

- The 12 s hold applies per ticker after every buy, and a new buy restarts it. Sell All skips held tickers.
- The seat limit is `max($180, safe income/s × 120)`, scaled by `rd_econ_2` (×1.35) and the Volatile challenge win (×1.25). It moves with income, so the buy label changes every frame.
- Dividends are capped at 30% of steady net revenue (36% with `rd_econ_2`) and stop in a brownout.
- Buy and sell buttons ignore a second click within 45 ms.
- Prestige wipes every position with no payout. A run at Ecumenopolis with a $9.1T VGLT cost basis showed `stockShares` `[0,0,0,0]` after the Ark (evidence `out-ladder2/log.txt`). Cash resets too, so selling first gains nothing. A bot does not need to liquidate.
- The static markup shows "Seat: $180/sh". The live pill says "/ticker".
