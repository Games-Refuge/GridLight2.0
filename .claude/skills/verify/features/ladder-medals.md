# Ladder: utility medals

Twenty-four achievements in the Ladder tab. Each earned medal adds +2% permanent plant output, and medals survive prestige. Cards light up as they are earned, and a toast announces each one.

## Sub-features

- `medal-grid`: `#medals-grid .medal-card` (24 cards, `#medal-card-<id>`). Earned cards have `.earned`. The tooltip is "<name> — <desc> (+2% permanent plant output)".
- `medal-badge`: `#medals-bonus-badge` ("10 / 24 · +20% output").

## How to get to it (user POV)

- Open the "Ladder" tab and scroll to "Utility Medals & Postcards". Medals are earned during play, for example First Spark (first generator), Parish Charter (Village), and Colony Ark (first new world).

## Driving it with gl.mjs

Preconditions:

- Fresh save with `#tut-skip-btn` clicked. For many earned medals, use Test panel `[data-cheat="preset_ecumeno"]` and say so.

- **Fresh.** `#medals-bonus-badge` reads "0 / 24 · +0% output". (observed on d34cc0a)
- **Prestige awards and keeps.** At `preset_ecumeno`, `readSave().medals` has 8 entries. After one Ark it has 9 (`m_seed1`). After a second Ark from Archipelago and buying a perk, the badge reads "10 / 24 · +20% output". (observed on d34cc0a)
- **Earn First Spark.** Crank to $15 and buy a dynamo (see crank-and-buy.md). `#medal-card-m_spark` gains `.earned` and the toast reads "🏅 Medal Unlocked: First Spark (+2% output)". (from code, not run)

## Gotchas

- Medal checks run on the game tick, so allow a second before you assert.
- `m_biomes` needs a completed Tidal, Mesa, or Crater world. `m_allbiomes` needs all three and 3+ worlds.
