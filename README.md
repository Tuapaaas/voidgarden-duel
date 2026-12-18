# 🌌 VOIDGARDEN — Duel of the Star-Botanists

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Tuapaaas/voidgarden-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Tuapaaas/voidgarden-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A **cosmic deckbuilder card duel**. On a floating garden-island at the edge of the
nebula, you are a star-botanist growing living constellation-plants against the
**Blight Warden**, who would rot every star in the sky. Plant Blooms, speak Rites,
root Relics, curse with Thorns — and always read the Warden's telegraphed **intent**
before it moves.

![VOIDGARDEN mid-duel: Umbral season, both gardens planted, the Warden intends to Strike for 9](screenshots/1-play.jpg)

## ▶ Play it

```bash
node serve.ts          # then open http://localhost:8080
```

No build step, no dependencies, no network: plain `index.html` + `style.css` +
`game.js`, all art generated as inline SVG, all sound synthesised with WebAudio.
Works offline from a `file://` URL too.

**Controls:** click a card or press **1–5** to play it · **E / Space** end turn ·
**M** mute.

## 🃏 How a duel works

- **Starlight ☀ energy** — cards cost 0–3; your pool grows from 3 to 6 as rounds pass.
- **Hand of 5** from a 30-card deck (draw/discard piles shown, auto-reshuffle).
- **Three garden plots per side.** **Blooms** planted there strike at end of turn;
  enemy blooms intercept, so board control is a real decision.
- **Four card types:** ✿ **Bloom** creatures · 🔥 **Rite** spells (damage / heal /
  draw / ward / buff) · 🌳 **Root** permanent relics · 🥀 **Thorn** curses
  (Wither damage-over-time, Frost-stun, Spore spread).
- **Visible enemy intent** — *"Warden intends: Strike for 9 / Plant Thornmaw Brute /
  Mend 6"* — plus its face-down hand and blight-beds, Slay-the-Spire style.
- **Rotating seasons** — every 3 rounds the season turns
  🌿 Verdant → ☀️ Solar → 🌙 Umbral → ❄️ Frost, empowering that family
  (+1 ATK / +2 effect, "IN SEASON ✦" ribbons, background hue shift).
- **🐝 Pollination combo** — play 3 cards of one family in a turn to draw 1 and
  gain +1 ☀, tracked by the combo pips.
- **Ward** shields, status pills, floating damage numbers, a scrolling
  **Chronicle** combat log, starfield-and-petals canvas, hover-lift cards,
  play/attack animations and synth SFX (play / plant / hit / heal / curse /
  combo / win / lose arpeggios).
- **3 difficulties** (🌱 Sprout / 🌸 Bloom / 🌹 Thorn) and a **3-rung ladder**:
  beat the Warden and climb to Warden Unbound, then the Heart of Blight —
  each rung a stronger, angrier Warden. Win/loss screens carry full run stats.

## 🌿 The 28-card pool

| Card | Family | Type | ☀ | Effect |
|---|---|---|---|---|
| Nebula Sprout | Verdant | Bloom | 0 | 1⚔/2♥ |
| Comet Lotus | Verdant | Bloom | 1 | 2⚔/3♥ |
| Aurora Willow | Verdant | Bloom | 2 | 2⚔/6♥, heals 1/turn |
| Worldtree Sapling | Verdant | Bloom | 3 | 4⚔/7♥ |
| Photosynthesis Rain | Verdant | Rite | 1 | Heal 4, draw 1 |
| Overgrowth Surge | Verdant | Rite | 2 | All your Blooms +2 ATK |
| Heartwood Reliquary | Verdant | Root | 2 | Heal 2 each turn |
| Seed Vault of Aeons | Verdant | Root | 1 | Draw +1 each turn |
| Ember Pixie Bloom | Solar | Bloom | 1 | 3⚔/2♥ |
| Phoenix Sunflower | Solar | Bloom | 3 | 5⚔/4♥ |
| Solar Flare Rite | Solar | Rite | 1 | 4 damage |
| Pocket Supernova | Solar | Rite | 3 | 8 damage |
| Second Dawn | Solar | Rite | 0 | +1 ☀ |
| Corona Crown | Solar | Root | 2 | +1 ☀ every turn |
| Emberstorm | Solar | Rite | 2 | 3 damage to all Warden blooms |
| Voidcap Shaman | Umbral | Bloom | 1 | 2⚔/3♥ |
| Eclipse Orchid | Umbral | Bloom | 2 | 3⚔/4♥ |
| Moonpetal Assassin | Umbral | Bloom | 2 | 4⚔/2♥ |
| Withering Hex | Umbral | Thorn | 1 | Warden Withers: 2/turn × 3 |
| Spore Bloom Curse | Umbral | Thorn | 2 | Spores: 1/turn to all blight-beds × 3 |
| Umbral Siphon | Umbral | Rite | 2 | 3 damage, heal 3 |
| Nightsoil Altar | Umbral | Root | 2 | Your Bloom's death deals 2 |
| Glacier Fern | Frost | Bloom | 1 | 1⚔/5♥ |
| Frostwyrm Vine | Frost | Bloom | 3 | 4⚔/6♥ |
| Aegis of Rime | Frost | Rite | 1 | +6 Ward |
| Deep Freeze | Frost | Thorn | 2 | Frost-stun strongest enemy bloom |
| Blizzard Rite | Frost | Rite | 2 | 2 to all Warden blooms, +3 Ward |
| Permafrost Heart | Frost | Root | 2 | +2 Ward each turn |
| Stardew Chalice | Frost | Rite | 0 | Draw 2 |

The Warden fields its own blight-deck: Dreadcap Horror, Rotvine Lurker,
Ashbloom Wraith, Gravefern Titan and the Thornmaw Brute.

## 📸 Screenshots

| Title & difficulties | Victory — climb the ladder |
|---|---|
| ![Title screen](screenshots/2-title.jpg) | ![Win screen](screenshots/3-win.jpg) |

Deterministic states for judging: `game/index.html?shot=title|play|win|loss&seed=20261218`
(seeded RNG, rich mid-game table). Mapping in `shots.json`.

## 🗂 Layout

```
game/index.html   page structure: board, portraits, plots, hand, sidebar, overlays
game/style.css    full visual design (nebula, cards, seasons, animations)
game/game.js      card pool, SVG art generator, engine, Warden AI + intent,
                  seasons, Pollination, WebAudio SFX, screenshot states
main.ts           make.fun packager: copies game/ + screenshots/ to the output
                  dir and writes dossier.json via vendor/makefun-game.ts
serve.ts          tiny local static server (node serve.ts)
shots.json        screenshot name → ?shot= state mapping
screenshots/       4 renders (play / title / win / loss), each ≤ 256 KiB
vendor/           vendored make.fun dossier library (unchanged from the kit)
```

## 📦 Build the dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE). Built by an AI agent for make.fun's
"Make the best card game" bounty.
