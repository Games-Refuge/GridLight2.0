# Sector tab: relay bus, stations, and doctrine

The Sector tab is the space hub. It shows a node inspector for the Sector Map, the Laser Relay Bus split between the swarm and the frontier planet, four upgradable Orbital Space Stations, and a link to the Imperial Space Doctrine in the Policy tab. The space HUD gauges above the tabs show the relay bus, the Orbital Battery Bastion, drone count, swarm power, and sectors won.

## Sub-features

- `sector-inspector` shows the node you clicked on the Sector Map in `#sector-insp-title`, `#sector-node-detail`, and `#sector-flow-summary`.
- `relay-split` sets the beam split with `[data-relay-pct="20|60|90"]` ("20% Swarm", "60% Bal", "90% Fleet"). `#space-relay-eff-tag` shows "Eff: N%".
- `stations` lists cards `#station-card-st_relay|st_battery|st_defense|st_shipyard`. Each card has a buy button `[data-role="btn"]` and a level tag `[data-role="lv"]`.
- `doctrine` has the jump button `#btn-sector-doctrine-jump` ("Doctrine: <name> ↗"). It opens Policy and scrolls to `#space-doctrine-section`, which has the cards `[data-doctrine="doc_balanced|doc_armada|doc_aegis"]`. The doctrine cards themselves are covered in [policy-space-doctrine.md](policy-space-doctrine.md); this file covers only the jump.
- `space-gauges` are `#space-bus-text`, `#space-bat-text`, `#space-tel-drones`, `#space-tel-combat`, and `#space-tel-sectors`.
- `sector-badge` is the `#space-event-badge` on the Sector tab. It shows ⚠️ while a space event is pending, or else the number of stations and wonders you can afford (see [space-events.md](space-events.md)).
- `mini-tickers` are rows under "Galactic Market Feed" (`#mini-ticker-VGLT` and the others). Clicking one opens the Market tab.

## How to get to it (user POV)

- Open the Sector Map. The console switches to the "Sector" tab.
- Click a station node on the Sector Map. The game selects it and opens the Sector tab.

## Driving it with gl.mjs

Preconditions:

- Apply `preset_space` from the Test panel (`#btn-cheat-toggle`, `[data-cheat="preset_space"]`, `#cheat-close-btn`). Then open `.tab-btn[data-tab="space-sector"]`.

Steps:

- **Doctrine jump (observed on d34cc0a).** Click `#btn-sector-doctrine-jump`. `hud().activeTab` becomes `policy`. Click `[data-doctrine="doc_armada"]`, then go back to the Sector tab. The jump button now reads "Doctrine: Armada Mobilize ↗".
- **Relay split (observed on d34cc0a, as part of the swarm loop).** Click `[data-relay-pct="90"]`. That button gets `active`, and after about 10 s `#swarm-formula-sub` shows a higher sustained relay TW (6.3 to about 9.3 TW after the preset).
- **Buy a station (observed on d34cc0a).** Click `#station-card-st_relay [data-role="btn"]` when it is enabled. The `[data-role="lv"]` tag goes from "Lv 1" to "Lv 2", and the money drops by the price shown. In the win-loop run, levels reached relay 5, battery 3, defense 2, shipyard 1 (`readSave().space.stations`).
- **Persist (from code, not run).** Station levels, relay split, and doctrine are stored in `readSave().space` (`stations`, `relaySwarmPct`, `doctrine`).

## Gotchas

- Station prices come from `SPACE_STATIONS`. The price is `baseCost × mult^lv`, and every station has a maximum of Lv 30.

  | Station | Base cost | Multiplier |
  | --- | --- | --- |
  | Relay | $2,500 | ×2.8 |
  | Battery | $12,000 | ×3.0 |
  | Defense | $35,000 | ×3.1 |
  | Shipyard | $90,000 | ×3.3 |

  After `preset_space`, relay and battery are already Lv 1.
- Each station level adds:
  - Relay: +12% relay efficiency (capped at 350%, or 450% with the Wormhole wonder).
  - Battery: +150 TWh Bastion capacity and +18% Surge.
  - Defense: +22% shields and −18% drone loss.
  - Shipyard: +2 drones/s automatically (only while gross relay is above 0.1 TW) and +10 drones per wing.
- Doctrine has a 10 s cooldown. Relay Concordat gives ×1.15 relay efficiency. Armada gives ×1.30 shields and ×1.25 shipyard. Aegis gives ×1.40 Bastion charge, ×1.12 shields, and halves the TWh cost of events.
- The Bastion charges at `swarmBusTW × 0.048 × chargeMult` TWh/s and drains during battles.
- Station buttons ignore a second click within 45 ms.
- The Policy tab shows `#space-doctrine-section` only while space is unlocked.
