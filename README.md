# Emberfall Duels

▶ **Play online:** https://lordsutan.github.io/emberfall-duels/

A card duel of four elements, played against the Ash Warden AI. Built as a
single-page browser game with no dependencies and no network requests: every
card, rule, animation and sound is generated in code.

![Battle](screenshots/1-battle.jpg)

## Play

Open `index.html` in any modern browser — it works straight from disk, and
as-is on GitHub Pages. The modular source lives in `game/` (serve that folder
with any static server to run it in module form).

## How it plays

- Four elements — Ember, Wave, Thorn, Stone — each beats the next.
- **Resonance:** play a card whose element beats the Warden's last played
  element and it strikes for +3 damage. Reading the Warden's colour decides
  duels.
- 16-card catalogue, two copies each: strikes, shields, hexes, mends,
  drains, surges and draws. Health 34, energy grows every turn.
- The Warden telegraphs its intent, hunts resonant and lethal strikes, and
  guards or mends when wounded.
- Mouse, or keys 1–7 to play a card, E to end turn, R to restart. Sound is
  synthesized with WebAudio.

## Structure

- `index.html` — standalone build (CSS + JS inlined)
- `game/` — modular source (`src/cards.js`, `duel.js`, `warden-ai.js`,
  `render.js`, `audio.js`, `main.js`, `table.css`)
- `screenshots/` — battle, title, victory, defeat

MIT licensed.
