# Iron Front v0.72 — Wrath of the Gods

## Fire movement and Kitana

A branch in `movementField` discarded every burning destination for vulnerable Red units in solo play and also rejected burning oil. Lighting the occupied hex and all exits could empty the movement preview even with points left. A single burning tile with a clear escape did not reproduce that lock in the human rules engine. There was no separate Kitana immobilization flag. Tapping the ground through the flames could also miss the model, so friendly occupants of burning ground can now be selected by hex in the movement phase.

Fire is a damage hazard. Both sides use ordinary terrain passability, available movement points and actual movement locks. AI evaluates route damage while choosing among legal moves. Vulnerable troops take the existing 1 HP on entry into a burning hex and the existing round tick if still there. Leaving for safe ground costs no extra HP. Burning oil has its own damage rules. The Oil Raider keeps its immunity and absorption. Spartan Fury prevents fire damage in range. Movement through flames works with or without the aura.

The pre-fix Chromium case failed with Kitana surrounded by fire. After the change she could enter a burning neighbour, lose one HP and use a second move to reach safety. The 390 × 720 touch test selected her through the fire and checked her actual coordinates, health and remaining movement. In separate rules tests a Molotov and Fire of Athens ignited occupied Kitana tiles. She took her round tick and left. The ground roster sweep exercised 96 faction and unit combinations on a burning start, a burning neighbour and a safe exit. Stun, immobilization, disabled, frozen and rooted states still prevented movement.

## Greece and Greek Island

Greece joins faction selection, army building, solo and local play, saved battles and World Dominance. Territory GR uses the existing geographic feature 300. Holding Greece unlocks the Hoplite. Both heroes require Greek nationality. Existing campaigns retain their participant lists.

Greek Island uses the existing 35 × 25 board, mirrored approaches, a village square and fountain, destructible whitewashed homes, cobbled lanes, olives, coastal water, beaches, explosive barrels and temple ruins. The neutral Medusa uses the existing wildlife setting. The map supports Domination, Annihilation and Capture the Flag. Siege retains its fortress. Artwork covers selection, battlefield, portraits, victory and Retro variants. The Hoplite and Leonidas portraits reuse the new Greek faction and victory illustrations. The four battlefield miniatures use the game renderer.

| Unit | Points | HP | Move | Attack | Defence | Range |
|---|---:|---:|---:|---:|---:|---:|
| Hoplite Commando | 115 | 4 | 6 | 4 | 3 | 10 |
| Leonidas | 230 | 8 | 6 | 4 | 3 | 6–9 |
| Alexandra | 215 | 6 | 6 | 4 | 3 | 9 |
| Medusa | Neutral | 10 | 4 | None | 4 | Abilities only |

### Hoplite Commando

The G3A3 and bayonet share a basic attack. THIS IS SPARTA! kicks an adjacent exposed foot target up to three spaces, with a three-round cooldown. The unit stops at the last legal tile. Clear land causes no damage. Non-swimmers drown. Houses or bunkers take one structural damage. Live barrels detonate. Colliding infantry each roll independently for one damage on 4+. A solid obstacle or map edge costs the kicked unit 1 HP. A statue behaves as a solid obstacle and stays in place. There is no chain shove. Fire applies on the actual route.

Shield Wall absorbs damage through the current round, with a four-round cooldown. Instant death can still apply. Spartan Revenge has a 30% chance of returning 1 HP of damage after damage from a hostile action. It cannot recursively trigger another retaliation.

### Leonidas

Dory and Akontion use current health. From highest to lowest health quarter, hit chances are 50%, 60%, 70% and 80%, damage is 2, 2, 3 and 4, and range is 6, 7, 8 and 9. Healing recalculates the tier. The damage cap is 4. Call to Spears places permanent movement barriers at range 12, with a five-round cooldown. Regular infantry die, heroes survive on a D6 roll of 4+ and survivors relocate to the nearest available legal tile with deterministic tie breaking. Spartan Sprint allows up to five extra movement points and an attack in one combat action, with a three-round cooldown. Terrain costs apply.

### Alexandra

- EMP Sphendone deals 1 basic damage at range 9. A damaging hit on a surviving target rolls a D6 for a stun. Regular infantry need 4+, heroes 5+ and vehicles 6. The lock lasts through the next round and a recovery window prevents immediate reapplication. A miss or fully blocked shot cannot stun.
- Serrated Xiphos deals 2 basic melee damage at range 1. Damaged infantry and heroes receive one pending bleed. At the end of their next movement phase a living, active allied medic within two hexes cancels it for free. Otherwise they lose 1 HP. Bleeds do not stack and vehicles cannot bleed.
- Come to My Aid! brings eligible regular infantry within radius five closer along legal paths without spending their ordinary actions. Cooldown four rounds.
- Fire of Athens ignites eligible cells exactly three hexes away for two rounds. The stationary ring has at most 18 cells and can hurt either side. Cooldown five rounds.
- Spartan Fury follows Alexandra at radius five for two rounds. She and eligible allied troops on foot ignore fire damage and gain 1 basic damage. The bonus does not stack and Mounted Independence still applies. Cooldown five rounds.

### Medusa and status timing

Medusa is a one-hex neutral mythological entity. She cannot make basic attacks or be converted by Baatar or Kitana. Petrifying Gaze reaches five hexes and locks a target for two rounds, then takes 1 HP on release. Serpent Venom reaches four hexes and takes 1 HP each of the next two rounds from a foot target. Both have three-round cooldowns. Gorgon's Curse uses a cone three hexes deep, locks for one round, has a five-round cooldown and causes no Gaze damage. Infantry and vehicles are vulnerable to both stone effects. Heroes resist on 4+. Statues block movement and provide cover. A recovery round separates petrifications. The preview can rotate for inspection. As a neutral actor Medusa chooses her own facing and resolves her turn automatically.

Bleeding checks at movement completion. After neutral actions the engine ticks ordinary fires, then resolves Greek statuses in unit order. Each unit takes due serpent venom and delayed Gaze damage before its expired protection and EMP flags clear. Existing venom, thawing and allegiance handling follow, then elimination, objectives and priority. Snapshots retain the Greek status fields, effect positions and remaining cooldowns. The server accepts Greek Island and uses the shared tactical engine. No database or credential changes are needed.

## AI and balance evidence

The Greek planner weighs displacement hazards, cover and shielding, spear denial, sprint exposure, rally positions, friendly fire, medic proximity and aura coverage. Medics value protecting bleeding allies. Medusa considers distance, incoming danger, priority targets, clustered units and cooldowns. She can move or wait without a basic attack.

The final run of `GAMES=12 node tests/gorgon-balance.js` used 12 deterministic seeds for each of nine formations under each configuration. Troops held position and returned basic fire while Medusa used the engine's movement and ability rules. Encounters lasted up to eight rounds. These are controlled encounters, not a population estimate of player win rates.

| Tuning | HP / move | Gaze / venom / cone | Cooldowns | Gaze turns | Resist | Venom per tick | Cone minimum / spacing |
|---|---|---|---|---:|---|---:|---|
| Light | 8 / 3 | 4 / 3 / 2 | 4 / 4 / 6 | 1 | 3+ | 1 | 2 / 2 |
| Selected | 10 / 4 | 5 / 4 / 3 | 3 / 3 / 5 | 2 | 4+ | 1 | 2 / 3 |
| Hard | 12 / 5 | 6 / 5 / 4 | 2 / 2 / 4 | 3 | 5+ | 2 | 3 / 4 |

| Tuning | Encounters | Mean observed rounds | HP lost by troops | Disabled unit-turns | Gaze / venom / curse uses | Medusa deaths |
|---|---:|---:|---:|---|---|---:|
| Light | 108 | 7.75 | 378 | 455 / 2,289 (19.9%) | 212 / 181 / 189 | 21 |
| Selected | 108 | 7.94 | 393 | 716 / 2,299 (31.1%) | 208 / 218 / 210 | 7 |
| Hard | 108 | 7.97 | 838 | 746 / 2,042 (36.5%) | 318 / 273 / 103 | 3 |

The middle setting retains the requested two-round Gaze and one-point venom, with less than half the total HP loss of Hard. No disabled observations recurred after exactly one intervening free round in this sample. That metric does not rule out later reapplication. All seven Medusa deaths in the selected setting were against the Greek group. Her survival against stationary non-Greek groups warrants live playtesting.

The 16 seeded AI battles used Greece on both sides against Russia, USA, Madagascar and Nepal across the three non-Siege modes and all difficulties. All finished. Greece won 10. The longest took 52 rounds. A previous diagnostic counted winners before translating swapped seat colours. These results use the corrected translation. One match exceeded the initial test time horizon, which was extended to 240 AI calls while keeping a per-call progression assertion. No game turn limit was introduced.

### Encounters by formation

Each row covers 12 games. The last column counts encounters in which the troops killed Medusa.

| Tuning | Formation | Rounds | HP lost | Disabled / observed | Gaze / venom / curse | Medusa deaths |
|---|---|---:|---:|---|---|---:|
| light | infantry | 96 | 48 | 72 / 264 | 24 / 24 / 24 | 0 |
| light | armour | 91 | 23 | 67 / 271 | 23 / 0 / 23 | 4 |
| light | heroes | 96 | 39 | 22 / 192 | 24 / 24 / 20 | 0 |
| light | mixed | 93 | 57 | 47 / 265 | 24 / 23 / 12 | 3 |
| light | defensive | 96 | 48 | 72 / 264 | 24 / 24 / 24 | 0 |
| light | aggressive | 96 | 48 | 72 / 288 | 24 / 24 / 24 | 0 |
| light | range | 96 | 48 | 60 / 240 | 24 / 24 / 24 | 0 |
| light | greek | 78 | 30 | 20 / 220 | 21 / 15 / 18 | 11 |
| light | status | 95 | 37 | 23 / 285 | 24 / 23 / 20 | 3 |
| standard | infantry | 96 | 36 | 84 / 252 | 12 / 36 / 24 | 0 |
| standard | armour | 96 | 12 | 96 / 288 | 24 / 0 / 24 | 0 |
| standard | heroes | 96 | 54 | 48 / 192 | 35 / 24 / 19 | 0 |
| standard | mixed | 96 | 48 | 84 / 252 | 24 / 24 / 24 | 0 |
| standard | defensive | 96 | 36 | 84 / 252 | 12 / 36 / 24 | 0 |
| standard | aggressive | 96 | 48 | 84 / 252 | 24 / 24 / 24 | 0 |
| standard | range | 96 | 60 | 96 / 264 | 24 / 24 / 24 | 0 |
| standard | greek | 90 | 51 | 74 / 259 | 26 / 23 / 23 | 7 |
| standard | status | 96 | 48 | 66 / 288 | 27 / 27 / 24 | 0 |
| hard | infantry | 96 | 96 | 60 / 204 | 36 / 36 / 12 | 0 |
| hard | armour | 96 | 12 | 120 / 288 | 36 / 0 / 12 | 0 |
| hard | heroes | 96 | 129 | 68 / 175 | 46 / 41 / 0 | 0 |
| hard | mixed | 96 | 84 | 84 / 204 | 24 / 24 / 12 | 0 |
| hard | defensive | 96 | 96 | 72 / 204 | 24 / 36 / 12 | 0 |
| hard | aggressive | 96 | 108 | 84 / 228 | 36 / 36 / 12 | 0 |
| hard | range | 96 | 96 | 60 / 204 | 36 / 36 / 12 | 0 |
| hard | greek | 93 | 113 | 106 / 267 | 39 / 31 / 16 | 3 |
| hard | status | 96 | 104 | 92 / 268 | 41 / 33 / 15 | 0 |

## Verification and limitations

- The final production build, changed JavaScript syntax checks, whitespace checks and npm test suite passed. The project has no standalone lint or type-check script.
- All 143 registered ability checks and 12 Hellas interaction groups passed. The latter include edge collisions, water, occupied land, buildings, barrels, fire, medic timing, EMP, Fury, damage and faction restrictions. Conditional EMP rates in 60,000 seeded rolls per class were 49.96%, 33.27% and 16.63%. Last Stand hit rates in the same-sized samples were 49.86%, 59.95%, 69.79% and 79.94%.
- Browser checks passed in Chromium with WebGL software rendering. They covered Kitana's burning pocket and touch escape, 290 card checks and 16 Greek checks per style in Modern and Retro. The model and village screenshots use a staged local test board.
- The storage service passed two-seat actions, identity checks, conflicting requests, retry, polling, three rounds, disk restart, wildlife activation, deletion and reuse for PINs 000, 999 and 072. The Greek test compares all restored units. Campaign checks include Greece, recruitment, economy, scenarios and recovery. Storage tests used local PGlite. No production database matches, migrations or configuration changes were made.
- Tuning remains provisional. The formation tests use stationary shooters, including the status-equipped roster, and measure lost HP and disabled unit-turns. They do not model free human movement, every special ability combination or all tactics. The 16 AI games are a smoke test. Physical device frame rates and a complete live multiplayer playthrough were not measured.
- Version 0.72 follows the existing 0.71 release. Costs, base attributes, the one-hex Medusa footprint, anti-lock recovery, collision handling, the timing of the medic check and tactical AI weights are implementation choices. No additional artwork files are needed to load these screens.

## Source and assets

- Rules, configuration and presentation use greece.js, greek-art.js, definitions.js, abilities.js, game.js, wildlife.js, malagasy.js, miniature and head modules, environment.js, art-direction.js, finish.js, index.html, territories.js and server/store.js.
- Artwork includes greece.svg, faction-greece.jpg, faction-greece-card.jpg, victory-greece.jpg, alexandra.jpg, medusa.jpg and the field-greece, retro-faction-greece, retro-greece and retro-victory-greece WebP files in terrain.
- Test coverage uses package.json, tests/fire-movement.js, fire-ui.js, fire_touch.py, hellas.js, greek-cases.js, greece-ai.js, greece-ui.js, gorgon-balance.js and the existing browser, ability, naval, wildlife, storage and strategy suites.
