# Iron Front v0.63 — Mongolia · Spirits of the Steppe

Local development branch `development/063-mongolia`. The starting revision was `3d2824a308447a558163825cc52f4a1c7498101e`. It includes the v0.61 battle service and the v0.62 campaign engine. The field client and the server still use the same tactical engine. No deployment, push, live database write or paid service is required for these changes.

## Roster

| Unit | Points | HP | MP | Attack | Defence | Range |
|---|---:|---:|---:|---:|---:|---:|
| Steppe Rider | 160 | 4 | 10 | 4 | 3 | 8 |
| Temüjin | 275 | 7 | 10 | 5 | 3 | 12 |
| Baatar | 225 | 6 | 7 | 4 | 3 | 10 |

Mongolia also fields the four standard infantry classes, tank, motorcycle and APC. The two native heroes use one standard attack die. The mounted archer is regular infantry for possession and deployment. Its own fire uses independent hit rolls. It cannot receive bonus health, inspiration, escort buffs or restored actions. Ordinary healing remains available.

## Rules and provisional choices

- **TNT Arrow** targets any in-bounds hex within 8. The centre and its neighbours take independent 4+ hit checks for 1 damage. Both sides are at risk. Pick a hex and confirm the footprint. A bunker shields its occupant. Triple Threat uses three 4+ rolls against one ground vehicle or 3 guaranteed structural damage. It recharges in 3 rounds. Both ignore obstacles. Like the Wind requires natural sixes from direct vehicle fire and rolls 75% evasion on air and nuclear strikes. A legal adjacent dodge uses no MP. A blocked dodge fails.
- **Temüjin** summons one Ghost Rider within 3. It has 10 MP, vision 5, no attack and an invulnerable internal HP marker. It may make one adjacent possession attempt on a regular infantry unit. Rolls of 5–6 transfer tactical ownership without resetting actions. Failure or host death starts a 5-round cooldown. Temüjin’s death removes the roaming summon or releases its host.
- **Engine Lance** uses up to 5 legal steps each way and no ordinary MP. The chosen landing is adjacent to a ground vehicle. Rolls 1–2, 3–4 and 5–6 deal 2, 3 and 4 damage. The planned retreat can end on the approach hex. **Burning Fear** deals 1 to adjacent enemies and seeks the farthest legal retreat up to 2 steps. Only priority adds suppression for the round. Both recharge in 4 rounds.
- **Garden of Eden** deploys one snake within 3, with 2 HP and 5 MP. Recharge is 4 rounds. Hidden snakes can be detected by adjacency or reconnaissance. Venomous Bite targets troops up to 2 away, using a shared adjacent tile when lunging. It deals 1 and schedules one 4+ roll for another 1 at the end of the following round. Medic treatment clears poison.
- **Gaia’s Nephew** wards Baatar against neutral wildlife. Within 5, a 4+ captures one neutral beast above a quarter of its original HP. A failed attempt, death or release begins a 5-round cooldown. The break threshold uses the unrounded HP ratio. Baatar’s death releases the beast. Changing sides stamps the current round to prevent a second neutral activation.
- **Like a Mole** switches layers without using an attack or restoring MP. Dig on open land without the flag. Move for 1 MP per dry hex. Select the current or a neighbouring legal surface tile to emerge. Recharge starts on surfacing and lasts 4 rounds. Dirt persists through the following round. A conventional impact rolls 4+ for 1 underground damage. Strategic strikes apply 2 damage to buried Baatar and can kill him. A tank can spend its shot guessing a tunnel location within 16, subject to line of sight and a 4+ impact check.
- **Wildlife** defaults to three wolves with 3 HP, 9 MP, detection 6 and an adjacent 1 HP bite. The Death Worm has 12 HP, 5 MP, detection 4 and a 3 HP adjacent attack. It travels below ground on patrol and surfaces on attack or every second round. Its underground blast threshold is 4+. These settings and most numerical choices live in `steppe.js`. The snake and wolf use defence 2, the worm uses 4.
- **Balance risks** include seven-hex fire without line of sight, the effective army swing from possession, and the tempo of a free emergence. The automated matches check legal play and progress. They do not establish equal win rates.

## Integration

- `steppe.js`, `definitions.js`, `abilities.js` and `territories.js` extend the registry. Existing unit slots stay fixed. Mongolia uses the existing Natural Earth feature 496. The new territory grants the Steppe Rider. Losing it removes future recruitment access while keeping purchased troops. Native heroes remain tied to nationality.
- `game.js`, `orders.js` and `server/store.js` implement movement, combat, AI, wildlife, server-side eligibility and snapshot projection. Steppe Warfare, Phantom Horde and Nature’s Ambush adjust range, reconnaissance, lance use, ambush and wildlife opportunities. Counterplay uses visible units and public dirt tracks. Creature selection uses the beast classification.
- `campaign.js` and `command.js` persist the chosen wildlife configuration. A captured unit keeps its campaign ID and nationality. The original owner receives the single casualty refund if the host dies. A living host stays in its original strategic army. New summons and captured beasts have no campaign ID and generate no refunds.
- Existing battle schema 61 and campaign envelope 62 accept the additional fields. Older campaigns keep their saved participants. Order IDs and revision checks remain in the database transaction. Detection derives from the restored board. Concealed opponents receive masked roster slots. As in the previous release, those slots retain type and identity metadata. The filter protects location data. Full anti-cheat remains out of scope. Solo saves can be edited locally.
- `miniatures.js`, `heads.js`, `finish.js`, `environment.js`, `index.html` and `interface.css` provide the miniatures, equipment, environmental rendering and presentation. `victory-mongolia.jpg` is original generated artwork used for selection and victory. `terrain/preview-steppe.webp` is rendered from the Three.js battlefield. The new models use procedural geometry.
- `package.json`, `tests/mongolia.js`, `tests/steppe-ui.js`, `tests/browser.py`, `tests/miniatures.js`, `tests/strategy.js`, `tests/map_previews.py`, `tests/expansion.js`, `tests/persistent.py` and `tests/world.py` cover the new workflows. The changelog, README and development progress file record how to resume.

## Verification

Run the README commands. For the Mongolia multiplayer variant set `STEPPE=1` on the persistent and world browser tests with a disposable development server. The browser test harness uses a local copy of Three.js, test-only access to the rules closure and software WebGL. The database tests run locally.

| Executed suite | Result |
|---|---|
| JavaScript syntax, static build and npm test | Passed |
| Native PostgreSQL temporary cluster | Passed row security, restricted role, write races, rollback and transaction retry |
| Browser ability cards and legacy rules | 176 and 206 checks passed |
| Expansion, Nepal, Pacific and knife suites | 102, 105, 116 and 9 checks passed |
| Three.js miniature suite | 146 checks passed, including separate cavalry height and joint checks |
| Steppe UI suite | 46 checks passed |
| Touch emulation | Selection, model drag, camera gestures, unit finder and turn handoff passed |
| Persistent Steppe battle | Independent profiles, third-seat rejection, retry after lost acknowledgement, recovery and phase handoff passed |
| World Dominance | Solo and two-profile tactical launch, restart and phase handoff passed |

The browser counts include earlier regression suites and multiple checks on the same features. They do not represent 906 distinct requirements. Headless checks use controlled board states and die values for boundary outcomes. Early failures included a missing ger occupation display, stale targeting after confirmation and legacy assumptions about registry size and mounted geometry, and a missing battlefield health icon for Steppe Riders and snakes. These were fixed and the affected suites rerun.

The full list of 178 acceptance scenarios was not independently certified. Outstanding manual checks include physical Android performance, art and animation review during a crowded match, all mixed-army and terrain combinations, every possible interrupted special action across two live connections, and extended human balance testing. Cinematic details use procedural effects. In particular, retreats and impacts are animated from the resolved order and may overlap. The original multiplayer projection still retains roster metadata. These development tests used local databases. Live latency testing remains outstanding.
