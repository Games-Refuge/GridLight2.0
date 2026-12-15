# Policy: imperial space doctrine

After the first world is seeded, the Policy tab gains an "Imperial Space Doctrine" section with three empire-wide doctrines. A doctrine sets orbital relay efficiency, swarm shields, Bastion charge, and space-event costs. Switching has a 10 s cooldown. The section shows even while the new world's council is still locked.

## Sub-features

- `doctrine-pick`: `[data-doctrine="doc_balanced|doc_armada|doc_aegis"]` (Relay Concordat, Armada Mobilize, Bastion Aegis). The default is Relay Concordat.
- `doctrine-cd`: `#space-doctrine-cd` reads "Orbital mandate", or "Cooldown · Ns" after a switch.
- `doctrine-jump`: `#btn-sector-doctrine-jump` on the Sector tab ("Doctrine: Concordat ↗") scrolls to this section.

## How to get to it (user POV)

- Seed a second world (see ladder-prestige.md). Space is unlocked from `worldsSeeded >= 1`.
- Open the "Policy" tab, either on the planet view or on the Sector Map, and click a doctrine card.

## Driving it with gl.mjs

Preconditions:

- Skip the tutorial with `#tut-skip-btn`. Then either use Test panel `[data-cheat="preset_space"]`, or use `preset_ecumeno` followed by a two-click prestige on `#prestige-btn`. Say in the report which precondition you used.

- **Section appears.** After one prestige, open `.tab-btn[data-tab="policy"]`. `#space-doctrine-section` is visible, `#gov-locked-box` is also visible (the new world is a Hamlet), and `#space-doctrine-cd` reads "Orbital mandate". (observed on d34cc0a)
- **Switch.** Click `[data-doctrine="doc_armada"]`. It gets `.active`, the other two are disabled, and `#space-doctrine-cd` reads "Cooldown · 10s". (observed on d34cc0a)
- **Persist.** Save Now. `readSave().space.doctrine` is `"doc_armada"`. A prestige keeps it. (from code, not run)
- **Jump.** On the Sector tab, click `#btn-sector-doctrine-jump`. The console switches to Policy and scrolls to the section. (from code, not run)

## Gotchas

- On a fresh save `#space-doctrine-section` is hidden (`display: none`).
- The Policy tab is one of the two planet tabs that stay visible in the Sector Map view; the other is Market.
