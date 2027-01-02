# Iron Front development log

## v0.61 • Baseline and serialization audit

- GitHub main and local v0.60 match at 91a790928a78ce445f76c53406b18d35c30e6250. Keep production unchanged.
- game.js uses a Blue PeerJS host, transient roster messages, revision-tagged orders and a redacted Red view. snapshot and receive preserve units, effects, structures, objectives and wildlife. Missing pieces include durable seats, roster drafts, terrain validation, log history, versioning, server concurrency and animation-independent neutral completion. The last flag update currently depends on travel finishing.
- Vercel iron-front has production-only Supabase and Postgres settings. Privileged values were not requested. No local or preview DB credentials. Validate against isolated PostgreSQL and request the existing Supabase integration for live schema verification.
- Next implement v0.61 storage, browser lifecycle, information panels and knife lunge. World Dominance remains gated on v0.61 validation. No new tests yet.

## v0.61 • Shared authoritative rules

- Created a per-request, headless rules context. The same game code resolves orders and deployment. The server completes wildlife and priority synchronously in one transition and records movement for playback. Snapshots now include schema, recent combat log, dice history and Gurkha observation state.
- Ran node tests/resolver.js. All seven maps reached round four after serializing and restoring each phase, including Yeti and crocodile activation checks. Broader action coverage, database-backed sessions and browser regressions still pending.

## v0.61 • Database service

- Added 061 SQL migration, private RLS tables, rate limits, seat hash validation, idempotent orders with row locks and revision checks, restricted lobby views and Vercel POST handler. No client-supplied state writes.
- Tests/storage.js passed both 000 and 999 in local disk-backed PGlite (PostgreSQL), including repeated migration, conflicting writes, duplicate actions, third-seat rejection, recovery, wildlife, three rounds, database restart and PIN recycling. Browser core regression suite passed 205 checks.
- Production-only Supabase credentials remain untouched. Live migration and pooled pg connectivity still require verification. Next up are dashboard, reconnect UI and tactical controls.

## v0.61 • My Battles and asynchronous clients

- Online now enters a PIN lobby with private recovery, independent drafts and confirmation, My Battles, delete votes, per-browser pending orders, retry, acknowledgement status and adaptive polling. Orders use the API instead of requiring a peer. Both players get filtered snapshots.
- tests/persistent.py passed with independent persistent Chromium profiles and local PostgreSQL. Blue closed before Red deployed, a third profile was rejected, partial MP survived a browser restart and the dashboard reflected the phase handoff. Corrected an initial test selector that read the ability title instead of unit count. No production deployment.
- Outstanding: ability inspection, lunge, more negative tests and confirmation of live Supabase access.

## v0.61 • Ability inspection

- Added shared ability metadata, category colours, cooldown and restriction feedback, builder inspection, and separate activation, targeting and confirmation controls. Neutral abilities can be inspected with no friendly selected.
- Browser ability suite recorded 144 checks across all five factions, wildlife and companions, including cancellation, cooldown inspection and explicit self activation.
- Remaining work includes the two-hex knife, accurate landing/area previews, broader regressions, live migration and end-to-end testing.

## v0.61 • Gunslinger and native PostgreSQL validation

- Implemented adjacent knife and range-two landing selection, hazard resolution, MP preservation, post-movement stab, AI risk scoring and server landing validation.
- Browser checks passed for nine knife scenarios, 206 core checks, 105 Nepal checks and 96 expansion checks. Corrected test selectors, compared restored tile coordinates instead of object identity, and updated the old empty inspection panel expectation to verify read-only inspection.
- Applied the migration to an isolated native PostgreSQL 17 cluster and ran tests/postgres.js through the same pg pool and service used by Vercel. Passed concurrent joins, RLS on tables, eight action races, CTF, two neutral rounds and deletion. The first RLS query mistakenly included indexes and was corrected to check ordinary tables.
- Still outstanding: hosted Supabase rollout, remaining browser regressions and multi-action server tests.

## Checkpoint 1 • v0.61 Persistent Multiplayer & Tactical UI

- Local multiplayer architecture validated with native PostgreSQL 17, PGlite restarts, independently closed Chromium profiles and server-side tactical scenarios. The local gate is passed. The hosted Supabase project has not been migrated or tested. Follow DATABASE.md before release.
- Browser runs recorded core 206, infantry and APC 96, Nepal 105, Solomon Islands 116, miniature 121, abilities 144 and knife 9 passing checks. tests/actions.js verified server lunge and interrupted lunge, sandbag, smoke, fire, tornado, bunker, eagle, drone, nuke and dual shell rehydration. tests/resolver.js completed all seven maps. Recent improvements mask concealed paths and include area preview shapes.
- Physical phone performance, prolonged multi-device testing, full failure injection and production build checks are outstanding. No production push or deployment.

## v0.62 • Geography

- Started after the local v0.61 checkpoint. Added an extensible registry and generated 240 geographic features from world-atlas 2 / Natural Earth at 1:50m with the Natural Earth projection. Included the upstream license. Added zoom, pan, ownership shading and accessible pin targets. USA temporarily uses Amazon Frontier.
- Generated the asset successfully. Campaign state, country list, tactical integration and tests still pending.

## v0.62 • Strategic turns and persistent forces

- Implemented two-sided priority, a unified solo AI, equal online distribution and neutral defence, army inventory, recruiting, dismissal, skips, invasion mode selection, mobilisation and deployment validation. All spending uses current tactical prices.
- node tests/strategy.js passed creation, economic, AI difficulty, mobilisation, foreign recruitment and extension assertions, including a sixth registry entry.
- Next integrate tactical AI, durable battle resolution, final scenarios and browser interface.

## v0.62 • Tactical integration and endgame

- Tactical deployments carry stable strategic IDs and native nationality, with AI phases using the existing planner. Results process permanent losses, refunds, territory transfer, history and final resistance stages together. Scenario formations use separate budgets. A tied final scenario favours its defender.
- node tests/conquest.js passed strategic assertions and scripted settlements for all three final outcomes, duplicate settlement rejection, and several actual tactical phases with Recruit, Veteran and Elite solo AI.
- Online campaign storage, UI, local saves, extended end-to-end testing and hosted verification still pending.

## v0.62 • Campaign durability

- Dedicated SQL table and API share seat security, row locks and revision checks. Solo saves atomically replace a local record containing the pending tactical board. A campaign and its pending battle are one consistency boundary.
- node tests/campaignDB.js passed PGlite restarts during battles at 000 and 999 alongside standalone records at the same PINs, retry, duplicate nationality rejection, pre-deployment privacy and deletion checks. Hosted 062 migration remains unapplied.
- Next build and test dashboard, mobilisation, strategy and gameplay UI.

## v0.62 • Strategic interface checkpoint

- Resumed with the command module, responsive campaign interface and tactical adapter present in the working tree. Preserved these files and verified command syntax. Browser and interaction checks still pending.
- GitHub main advanced to db2115e with new illustrated faction cards and battlefield layout. Integrate both additions before running browser regression tests. No production changes.

## v0.62 • Independent campaign browser sessions

- Merged both upstream additions from db2115e. The 390 px Chromium touch test handled the world map, solo AI, tactical phase and full browser restart. The online test first encountered a missing USA artwork file. Corrected its name, checked every territory feature and asset, then reran with two separate persistent profiles. Both prepared armies, deployed, reconnected and handed off a phase successfully.
- The world browser harness uses local Three.js and turns off continuous animation for software GPU testing. No physical device or live hosted service claims.
- Next add actual map thumbnail renders, run the local Vercel build, test rollback, AI and anonymous access controls and review remaining defects.

## v0.62 • Tactical previews and build review

- Captured six battlefield images using the Three.js renderer, connected them to the map and corrected neutral income text. Removed a duplicate exit control.
- The first local Vercel build succeeded but its default static output contained test code, migrations and server sources. No credentials were embedded. Added an explicit public build directory to restrict static output to runtime assets, browser modules and license. A fresh verification follows.

## v0.62 • Native transaction and deployment checks

- Rebuilt locally with Vercel CLI. Confirmed both server functions and a restricted static tree. Only server/rules.js, the client-safe adapter, appears under static/server.
- Native PostgreSQL 17 applied both migrations, denied an unprivileged role, and passed fault injection after a decisive knife strike but before SQL commit. Retry applied the single battle result, transfer and Avalon unlock exactly once. No public deployment.
- Outstanding: hosted database access, mobile controls and final regression checks, late game stress and resource review.

## v0.62 • Neutral armies and recovery

- Reserved valid combinations of repeatable troops when filling native garrisons. All five homelands spend exactly 1,000 points across Recruit, Veteran and Elite.
- Added both-seat garrison attrition, hidden deployment, reserve survival, 42-point casualty refund, conquest income and map asset checks. Included endgame tests in npm test. The complete Node suite passed.
- A fresh two-browser standalone test at PIN 000 passed deployment, third-seat rejection, lost acknowledgement and same-ID retry, recovery on another device, browser restart, movement budget, phase handoff and dashboard checks.
- Remaining work includes the final browser suite, campaign UI review and hosted validation.

## v0.62 • Shared validation and browser regressions

- Applied one tactical order boundary to standalone, campaign and local solo orders. Added assertions that wrong-phase, inactive-seat and unknown-unit submissions leave campaign revisions unchanged. Fixed territory singulars and final winner labels.
- npm test passed again. Native PostgreSQL passed row security, write races, rollback and retry. The complete PIN 000 campaign browser test passed for solo and online, including two independent profiles and browser restarts.
- All nine Chromium suites passed. Core 206, APC/infantry 96, Nepal 105, Solomon Islands 116, miniatures 121, ability cards 144 and knife 9. Both touch suites passed separately. All 41 JavaScript files passed syntax checks. The local Vercel build included both APIs and the shared order module. Its public files contained neither database variable name.
- Updated the runbook, changelog and local testing instructions. Remaining checks include final PIN 999 browser rerun, additional tactical snapshot fixtures, live database configuration and physical device testing.

## Checkpoint 2 • v0.62 World Dominance

- Final PIN 999 tests passed for standalone, solo and online campaigns on a fresh development database. The profiles closed independently, resumed the same state and handed off the phase. The server accepted a recovery credential from another profile after a lost response and idempotent retry.
- Added tests/snapshots.js to npm test. Fixed fixture assumptions about bunker serialization order and the underwater fired-round field. JSON checks passed for passengers, shark links, eagle, concealment, terrain loss, structures, objectives, Yeti and Fire Squad. Final npm test, 42 JS syntax checks and git diff --check passed.
- The previous commit contains the runtime verified by the last Vercel CLI local build. This checkpoint adds tests and records results. No public deployment or push. The v0.61 checkpoint is 6016bfe55e842cca3d71d4943e029f68d16d69fd.
- Remaining release work includes applying the two migrations on Iron side, checking hosted pooler settings, secure preview validation, physical Android performance and longer balance and load testing. The local harness does not independently certify all 215 requested cases. The final battle outcomes have scripted coverage. The USA uses Amazon Frontier and final draws favour the defender.

## v0.62 • Hosted Supabase verification

- Inspected the existing Iron side project on PostgreSQL 17.12. There was no iron_front schema or migration history. Applied the committed 061 and 062 migrations through the Supabase migration API. Confirmed both history records. No existing game data was changed.
- Verified private schema access, table privileges, RLS, unique indexes, PIN format and different-seat constraints. No anon, authenticated or service_role access to the three tables. Supabase reports only three informational RLS-without-policy notices, expected for the server-only model. Health and performance advisors returned no findings.
- Inserted synthetic engine-generated battle and campaign snapshots at the same PIN under separate UUIDs. Read both back exactly at revisions 0 and 1 across separate hosted requests. The local rules engine resolved one move in each game. Both seat views restored the movement point and campaign preparation remained private. Conditional stale writes affected zero rows. Removed only the two test records and verified their absence.
- Verified Vercel's public Supabase URL matches Iron side. POSTGRES_URL is sensitive, belongs to the same integration and is scoped to Production. No database credential was read. The check used Supabase SQL directly, separate from the local two-browser API tests. Preview-to-database TLS, deployment and real browser reconnection against Vercel remain unverified. No push or deployment.

## Production activation • v0.62

- Owner authorized release. npm test and build passed. Pushed 0c4fd3d to main. Vercel reached READY and the public HTML and game.js matched the release. Both online APIs initially returned 503. Vercel logged a pg SSL configuration warning.
- Added Supabase's published CA for verified TLS to managed hosts and credential-free error codes. URL parsing, hostname scope, CA fingerprint and verification tests passed. Native PostgreSQL passed concurrency and rollback tests. Production database verification pending redeployment.

### v0.63 · Register Mongolia, roster, portraits and articulated mounted miniatures

Milestone 1. Added append-only unit slots, both heroes, flag, selection and victory illustration, and mounted geometry. Roster, costs, miniature bounds and existing headless resolver tests passed. Next implement mounted fire, evasion and buff exclusions. No production changes.

### v0.63 · Resolve mounted artillery and strike evasion through tactical orders

Milestone 2. Rider fire, area previews, simultaneous projectiles, no-cover attacks, vehicle hit threshold, strike evasion and outside buff exclusions. Orders tested against vehicles, friendly fire, an empty border hex, excessive range and infantry rejection. Default arrow hit 4+. Next implement Temüjin.

### v0.63 · Implement spirit possession, cavalry charge and fear orders

Milestone 3. Added ghost detection and invulnerability, reversible allegiance, single spirit slot, charge and retreat planning with hazards, fear displacement and suppression. Deterministic order tests passed for possession outcomes, nationality, three lance damage bands, alternate landing and suppression with both priorities. Next implement Baatar and wildlife control.

### v0.63 · Implement snake ambush, wildlife allegiance and underground orders

Milestone 4. Added snake model, poison, healing, wildlife ward and control, dig and surface orders, trails and explosive saves. Tests passed for snake lunge, poison schedule, Yeti control, rejection below threshold, underground travel below occupied land, surfacing costs, and legacy actions. Next build Steppe terrain and neutral turns.

### v0.63 · Build Mongolian Steppe, gers and selectable wildlife patrols

Milestone 5. Symmetric open deployment lanes, ger settlements, dry grassland and Gobi zones. Added four settings and one neutral activation per round. Restored all settings through ten phase changes. Fixed missing ger occupation panels after a failed browser render and generated the map thumbnail from Chromium. Next add AI tactics.

### v0.63 · Teach tactical AI mounted fire, spirit scouting and wildlife tactics

Milestone 6. Added contact-based shot scoring, separation, anti-lance positioning, approach routing, spirit and snake handling, beast capture and trail targeting. Multi-round headless exercises completed on Recruit, Veteran and Elite. The full suite reached a stale mock country count assertion. Next update that assertion, lobby configuration and campaign persistence.

### v0.63 · Connect Mongolia to versioned saves, lobby validation and World Dominance

Milestone 7. Configured Steppe wildlife in both namespaces, preserved pre-Mongolia drafts and original campaign participants, and integrated tactical UI. Retained schema 61 and campaign envelope 62 with optional fields. Possession changes only tactical allegiance. Settlement uses campaignId and the original army to charge each lost unit once. A living host remains with its original army. Summons and wildlife have no campaignId. Passed the local database suite, Mongolia campaign settlement and unlock tests, 176 browser panel checks, 102 expansion and 105 Nepal checks. Two persistent browser profiles on the Steppe and a third recovery profile verified asynchronous setup, denied joining, same-ID retry, recovery and phase handoff. Next expand focused browser and rules checks and review remaining edge cases.

### v0.63 · Verify Mongolia orders and refine mounted combat, wildlife and mobile controls

Milestone 8. Fixed ghost traversal, ger occupation, targeting cleanup, mounted model checks and a proximity vision leak from underground Baatar. Added independent tests for AI decisions, control thresholds, death and possession, concealed units and save restoration. Syntax, static build, public credential marker scan, npm test and disposable native PostgreSQL passed. Eight Chromium suites recorded 904 checks across development. Touch emulation and independent browser profiles passed battle and campaign restart and phase handoff with Mongolia. See MONGOLIA.md for coverage and assumptions. Physical Android performance, complete 178-case certification and human balance trials remain open. Owner authorized release. Next publish this commit through main and verify the live site.

### v0.63 · Production HUD follow-up

The owner authorized production. Commit 3f45fce reached Vercel READY on iron-front-five.vercel.app. Ten production files matched the build, and the two read-only API probes returned the expected absent-save result. A phone-sized live Chromium match exposed a missing class badge above the Steppe Rider. Added explicit Rider, snake and captured Yeti badges and a health-only fallback for future units. Tests now check all registered badges. All 46 Steppe UI checks, npm test and the static build passed. Next verify the corrected live HUD and retain physical-device and balance testing as follow-up.

### v0.64 · Baseline

Started from 33b311c on release/v0.64-visual-ability-reliability. Every existing suite passed before any change. A new test for each ability then exposed real faults in that code: abilities accepted without a valid target, construction blocked on cleared ground, missed ammunition bonuses and a battle frozen by wildlife.

### v0.64 · Ability reliability

One legality check now drives highlights, taps, restrictions and execution in the browser and on the server. ABILITY_AUDIT.md lists each repair and the result of all 86 abilities. All 62 active abilities also complete by touch at 390 px and by mouse on desktop. Retry, double submission and reconnection tests confirm that an order applies once.

### v0.64 · Visual consistency

Added a location image for each of the eight battlefields and one card for factions, opponents and battlefields. No image generator was available, so the locations are composed renders of the game's own terrain and miniatures. They are not paintings like the faction art. The faction paintings are untouched. The World Dominance map uses the same location images. The old preview-*.webp files are no longer shown but stay in the repository.

### v0.64 · Local verification

| Area | Result |
|---|---|
| npm test, syntax checks, static build | PASS |
| Browser suites: rules 206, cards 176, miniatures 146, Pacific 116, Nepal 105, expansion 102, Steppe 46, knife 9 | PASS |
| Phone touch suites and 184 selection card checks from 320 px to 1280 px | PASS |
| 38 AI against AI matches on seven maps | PASS, all finished |
| Online battle and campaign, two separate browser profiles, including the Steppe | PASS on local servers |
| Solo World Dominance with browser restart | PASS |
| Native PostgreSQL 16: concurrency, row security, rollback, retry | PASS |
| Physical Android phone | NOT TESTED |

### v0.64 · Database

No migration is needed. Migrations 061 and 062, the server functions and the save format are unchanged. Hosted data was not touched.

### v0.64 · Hosted checkpoint

- Vercel built the preview for 621633a successfully. Vercel Authentication protects the page, so the preview itself is NOT TESTED. The protection was left on.
- Production still serves v0.63. Five live files match main byte for byte. One read-only call each to the battle and campaign APIs reached the database and returned the expected absent-save result.
- BLOCKED without account access: hosted migration history, table policies, environment variables and runtime logs. Earlier entries record their v0.62 state. Earlier notes also say the database connection is set for Production only, so online play is not expected to work on the preview.
- main can fast-forward to this branch. Next: test the preview, merge, then verify production with a disposable two-player battle and campaign.

### v0.64 · Production release

The owner approved the release. main fast-forwarded from 33b311c to 6f1d17b and Vercel deployed it to iron-front-five.vercel.app. The owner did not report a preview test, so the preview stays NOT TESTED.

- All 63 public files match the build. A phone-sized and a desktop browser started a solo battle on the live site and played through the computer's turn without errors.
- Two browser profiles played a live online battle: separate deployment, refused third player, lost reply with one retry, recovery on another device, restart and phase handoff. PASS.
- Two profiles started a live World Dominance campaign, prepared separately, launched a battle, restarted and handed over the phase. PASS.
- Both temporary games used the unused PIN 847 and were deleted. Follow-up reads confirmed they are gone. No other save was opened.
- Three.js came from a local copy in these browser checks because this environment blocks its public CDN.
- Still BLOCKED: hosted migration history, policies, environment variables and runtime logs. Still NOT TESTED: a physical Android phone.
- To roll back, promote the 33b311c deployment in Vercel. No database step is needed.

### v0.65 · Retro RTS graphics

Started from ccbea29 on release/v0.65-retro-graphics. The owner asked for a second graphics mode in the manner of early 2000s strategy games, chosen on the home screen. The art is original. No assets, logos or names from another game are used.

- `retro.js` turns the existing models into voxels, so animations, unit roles and tap targets are shared with the modern look. It also supplies pixel ground, plants and rocks, the near-isometric camera and the final low-resolution palette pass.
- The choice lives in `localStorage` as `ironFront.style`. Modern stays the default. Saves, server rules and the database are unchanged, and no migration is needed.
- Repaired in both modes: replacing a ground placeholder with its full texture raised a WebGL error if the placeholder had already been drawn.

| Area | Result |
|---|---|
| npm test suites, syntax checks, static build | PASS |
| `tests/retro.py`: home screen fit, stored choice, 216 models, eight battlefields, picking, switching back | PASS, 112 checks |
| Every browser suite in modern | PASS |
| Rules, cards, expansion, Nepal, Pacific, Steppe, knife and touch suites in retro | PASS |
| 64 ability UI cases by touch and 64 by mouse in retro, 64 by touch in modern | PASS |
| 276 selection card and victory art checks in each mode | PASS |
| Online battle and campaign with one player in each mode, solo campaign in retro | PASS on local servers |
| Speed on a physical phone | NOT TESTED |

The touch suite sometimes lost a tap sent straight after a flick. v0.64 does the same in 2 of 12 runs. With a pause after each flick 16 of 16 runs passed, so the suite now waits like a hand does.

main gained f1a23da from the owner during this work: separate faction portraits, lighter phone cards and new victory paintings. It is merged here unchanged, and retro has pixel versions of all of these pictures. The test and browser suites in the table passed again on the merged code. The online checks and the 38 AI matches ran before the merge, which only touched pictures and layout.

The owner then asked for a single button. The home screen now has one switch that flips the graphics mode with each tap.

### v0.65 · Production release

The owner approved the release. main fast-forwarded from f1a23da to 9f90607 and Vercel deployed it to iron-front-five.vercel.app.

- All 97 public files match the build.
- At phone and desktop sizes, the live toggle switched both ways, kept its choice after a reload and a solo battle played through the computer's turn without errors.
- Two browser profiles, one in each graphics mode, played a live online battle with separate deployment, refused third player, retry, recovery, restart and phase handoff. PASS. The battle used the unused PIN 847 and was deleted.
- NOT TESTED on production: a World Dominance campaign on this version, and a physical phone. Three.js came from a local copy in these checks.
- To roll back, promote the f1a23da deployment in Vercel. No database step is needed.

## v0.66 · Leviathan and the Naval category

- Unit 23 has its own kind, `naval`, appended to the roster so stored armies keep their numbering. Saves stay on schema 61. A unit stores `deployed` (the round it deployed) and `frozen` (the last frozen round). Land and naval form follow from the terrain, so they cannot disagree with the position.
- Movement: each hex costs 1. A step onto land is allowed while the total stays within 5, and the sixth point exists only on water. A bridge counts as land, so a boat may pass one but not end its sixth step there.
- Deploy is a combat action on open water. Weapons are ready from the next round.
- The laser uses the normal hit roll (4+, harder with cover, smoke and trees) and a hit always deals 2 HP. There is no separate wound roll. A friendly Ammo Station adds its usual +1.
- Freeze lasts for the rest of the round and the whole next round. Otherwise a target that had already acted would lose nothing. Flying and buried units are not affected.
- The barrage passes six targets to the rules, all the same today, so distributed targeting only needs a different list. Missiles arc over obstacles.
- Magnetic Pull uses the nearest free water hex to the target that is closer to the Leviathan. Vehicles that already swim cannot be pulled, and an enemy Leviathan on land floats when pulled.
- Retro voxels are cached per moving part, and all three forms pose the same parts. No form is stored in the cache, so one form can never show another's picture.
- The requested concept artwork was not in the session or the repository. The model follows the written description.

| Area | Result |
|---|---|
| `tests/leviathan.js`: movement, deployment, all weapon outcomes, freeze expiry, saves, fog, campaign, six factions | PASS, 19 groups |
| `tests/browser.py --naval` in each mode: builder, models, controls, previews, AI in three postures, graphics switch, six factions | PASS, 276 checks each |
| `tests/naval_online.py`: Retro against Modern on a local server | PASS |
| 89 ability rules, 67 abilities by touch in each mode | PASS |
| 38 computer-only matches as before, 30 with Leviathans | PASS, all finish |
| Every existing suite in modern, and the retro set used for v0.65 | PASS |
| Online battle and campaign with mixed graphics on local servers | PASS |
| `tests/browser.py --network` | FAIL before and after this work. It drives the peer-to-peer code that v0.61 removed |
| Physical phone, live site, live database | NOT TESTED |
| Release | BLOCKED until the owner approves. Nothing was pushed |

## v0.67 · Madagascar — Black Gold

- Units 24 (Inferno Chameleon) and 25 (Armoured Assault Carrier) are appended to the roster. Neither can be recruited. Saves stay on schema 61 and gain optional fields: `props` for barrels and tanker, `unlocked` for the Chameleon Adaptation, `veil` and `unveiled` per unit. Older saves load without them.
- The Carrier reuses the Amphibious APC transport code. Its Active Protection System depends only on the terrain under it. It works on water and applies to abilities, displacement and freezing. Basic attacks and burning oil still hurt.
- Units leave a Carrier only while it is on land. A Carrier lost at sea takes everyone aboard with it. On land, survivors lose 1 HP.
- A Carrier on its own does not keep an army alive in Annihilation.
- The tanker is one structure of three hexes with 6 HP. Barrels have 2 HP. One blast hurts a unit once per exploding stack.
- Invisibility is a free action. It is unavailable in a round in which the unit has attacked. There is no reward if the beast dies in the wildlife phase.
- Domination uses both refineries and the central road, and scores from round 7. In computer matches with scoring from round 1 the defenders won before the landing force arrived.
- Molotov Cocktail still cannot target water, as on every other battlefield.
- `server/store.js` left the PIN out of poll answers since v0.61. A waiting client could not poll again after its opponent moved. `tests/storage.js` now covers this.
- The requested concept images were not in the session or the repository. The map and both models follow the written description.

| Area | Result |
|---|---|
| `tests/madagascar.js`, `carrier.js`, `chameleon.js` | PASS, 18, 16 and 20 groups |
| `tests/browser.py --invasion` in each mode | PASS, 72 checks each |
| `tests/madagascar_online.py`: Retro against Modern on a local server | PASS |
| 95 ability rules, 67 abilities by touch in each mode | PASS |
| Computer against computer, Domination, 40 matches | 18 won by the landing force, 22 by the defenders |
| Computer against computer, Annihilation, 36 matches | 19 won by the landing force, 3 by the defenders, 14 undecided after round 24 |
| 92 regression matches on all battlefields, half with Leviathans, 24 on Madagascar | PASS, all finish |
| Every existing node and browser suite, both modes, and the online suites | PASS |
| `tests/browser.py --miniatures` in Retro | FAIL before and after this work. It counts details of the Modern models |
| `tests/browser.py --network` | FAIL before and after this work. It drives the peer-to-peer code that v0.61 removed |
| Physical phone | NOT TESTED |

Balance note: the free Carriers favour the landing force when armies fight to the end. Fewer Carriers, less HP or a weaker turret are the obvious levers, all in `carrier.js`. The values follow the owner's specification and need a decision after playtests.

## v0.68 · Inferno Chameleon model

- The owner supplied the concept sheet. All values on it already matched the rules, so only the model, its skin finish and the origin of its fire changed.
- `finish.js` has a new `scales` finish. `retro.js` gives the same parts blotched voxels.
- The Assault Carrier has 6 HP instead of 8, as decided by the owner. Computer matches afterwards: Annihilation 21 won by the landing force, 3 by the defenders, 12 undecided after round 24 (19, 3 and 14 before). Domination 17 and 23 (18 and 22 before). The change alone does not shift the balance between computer players. The turret and the number of free Carriers are the next levers.

## v0.69 · Toa, Māori warrior

- Unit id 26, appended. New Zealand's Gunslinger is retired from recruitment only. Battles and campaigns that already hold one remain valid (`retired` in `definitions.js`).
- `toa.js` holds the values, model, poses, symbols and descriptions. `game.js` has one block of rules (`champion`, `divert`, `hookRoutes`, `challenge`, `execute`, `throwHook`) and one block for the board (`toaFX`, `animateToa`, `showAura`).
- All on Me stores the last round it covers. It always spans exactly one enemy combat phase, whoever has priority. The nearest active Toa takes the attack and the attack never moves on from him.
- Units on foot means infantry and heroes, as in the other abilities. Grenades, shotguns, air strikes, explosions, fire, mines, suppressive lines and house storming are not targeted attacks and are never redirected.
- The hook only uses hexes the target could enter itself. It never drags through rocks, buildings, trees, fences, water or units, and never away from the Toa.
- Older clients need a reload to see the new unit. The schema is unchanged and no migration is needed.
- No recruitment limit, as decided by the owner. Points alone cap an army at five. Cost 180 is a proposal from the specification and needs a decision after playtests.
- Known and unchanged: a unit can walk onto an enemy it cannot see in a bush, so two units then share that hex.

## v0.70 · Madagascar faction

- Unit ids 27 (Oil Raider) and 28 (Ring-tailed Lemur) are appended. The heroes use the existing hero slots 4 and 5. All numbers are in the `malagasy` table of `malagasy.js`.
- No reference artwork was attached to the assignment. Models follow the written descriptions.

### Values chosen for playtesting

Oil Raider attack 3, defence 3. Double or Nothing burns for two rounds. Baobab Guardian attack 4, defence 4. Kitana attack 4, defence 3, blowpipe range 4. Lemur defence 2, wild lemurs walk up to 3 hexes. Bound in Earth succeeds on 2+. Prices 150, 180 and 180.

### Interpretations

- Kitana and lemurs can dodge the direct hit of a Molotov or flame line because an enemy aims it at them. They cannot dodge burning ground, exploding barrels or tank tracks.
- A frenzied soldier acts in the neutral activation of this round and the next, then returns to his army. Kitana can hold one at a time.
- Sabotage covers the two full rounds after the one it happens in. Harassment takes this round's action if the target has not acted yet, otherwise the next one.
- The flame line stops at solid walls. Roots skip water, bridges, buildings and burning ground.
- A summoned lemur acts from the next round.

### Balance questions

- Madagascar won 11 and drew 1 of 12 computer battles against other factions. The computer plays every ability but opponents have no special answer to them. Human playtests should decide on prices.
- Two lemurs in a row can keep one vehicle out of the battle for most of the game.
- Bound in Earth has a 5 in 6 chance at range 10 and lasts all battle. It hits single-tank armies hardest.
- Kitana combines 3 HP per blow with a 50% dodge.
- Roots of Evil has no limit on covered hexes over a long battle.
- A Raider beside several separate fires heals up to 3 HP per round.

### Limits

- A lemur that walks during its owner's movement phase gives itself away to an attentive opponent. The server sends no owner, but it cannot hide the moment of the move.
- Battles saved before v0.70 load without barrels, except on Madagascar.


## v0.71 · Wildlife

- Unit ids 29 (Angry Gaggle), 30 (Polar Bear), 31 (Giant Anaconda) and 32 (Giant Moa) are appended. `wildlife.js` holds the registry of species per battlefield, all numbers, texts and symbols. `wildlife-models.js` holds the models and poses. The rules and AI are in one section of `game.js`.
- `wildlifeEnabled` is the only setting. The old Yeti, crocodile, Chameleon and Mongolia options are read from older saves and turned into it. Saves carry the species they started with, so a battle under way never gains or loses animals.
- The citadel has no native wildlife. In Siege no animals appear.
- Animals act in the neutral activation, one after the other, with server dice. The client only shows the result.

### Values chosen for playtesting

Sight: Worm 6, Gaggle 8, Anaconda 6, Moa 9. Longest path in The Hunt Is On 12 hexes. Attack and defence of the new animals follow the older ones. Rock On! uses the normal shooting dice.

### Interpretations

- A stunned unit (Stunning Roar) keeps attacks and abilities that do not move it. Honk of Doom blocks standard attacks and offensive abilities in the next combat phase the unit has not used yet.
- The Final Roar does not move units that are dug in, rooted, held, frozen or protected at sea. Trapped units go as far as they can.
- Green Poop lasts three rounds and is renewed instead of stacked. A hex costs 3 movement in total.
- The Polar Bear keeps its quarry when it hides or goes underground and chooses another only when the first is dead. It follows any side and other animals.
- Baatar can tame every animal except the Chameleon. One action tames one wolf, never the pack, and a tame wolf cannot use the two pack abilities. The Gaggle is one unit.
- The Death Worm always surfaces where it stops.
- Tame animals keep their abilities and are ordered through the same targeting, preview and confirmation as heroes.
- Swarming Bomb needs open water up to the hull. An Assault Carrier can intercept it.

### Balance questions

- The Death Worm removes any unit in one of three attempts, heroes and tanks included.
- The Bear deals 3 HP every round without a pause and never gives up. Vehicles are the answer to it.
- Honk of Doom can silence a tight group for a round. Spread out.
- Three wolves together have 15 HP in total and bite three times.
- Final Roar can throw a landing back several rounds.
- In computer matches Tail Slap is rarely chosen, because amphibious vehicles seldom swim past a crocodile.

## Miniature art update on v0.71 Wildlife

- Audited the seven-faction build at `18a294e`. Checkpoints cover lighting and kits, mechanical and animal rigs, weather and scenery, animation and effects, builder framing, voxel batching, render cost and QA.
- Local production build, syntax and game suites passed. Browser checks included all 48 model and wreck entries and 10 scenery views in both styles, plus two touch workflows. See [visual report](VISUAL_REPORT.md) and [inventory](VISUAL_INVENTORY.md) for reproduction, timings and limitations.
- Follow-up work includes real Android GPU and thermal measurements, reducing the Retro shadow refresh draw count and adding individual reload or boarding poses where the shared timing currently applies. The gallery stays on loopback.

## v0.72 — Wrath of the Gods

- Fire movement checkpoint bde4cb3 removes the AI fire path veto, retains hazard costs and improves friendly selection in flames. The escape case failed on the old build and passed after the change.
- Registered Greece, Greek Island, Hoplite Commando, Leonidas, Alexandra and Medusa. Integrated persistent orders, campaign recruitment, AI, visuals and status effects. Gorgon's Curse and Gaze now have separate damage timing. A completed elimination always receives result text.
- Build, syntax, npm regression, 143 ability checks, 96 ground roster cases, touch, Modern and Retro checks, campaign recruitment and local database restart passed. Repeated 324 Medusa encounters and 16 complete AI matches. See [settings and findings](GREECE.md).
- Follow up with physical Android play and longer mixed-army trials. Watch Medusa survival and long-running elimination games. No database changes required.

## v0.73 — Boots on the Ground

- Rules, icons and texts in `infantry.js`, models in `infantry-art.js`, board code in the section Core infantry of `game.js`. See [INFANTRY.md](INFANTRY.md).
- Ability keys are append-only. 1, 3, 8 and 11 belong to retired abilities and stay reserved. Old effects `heal`, `ammo`, `sand` and the field `aim` still load and run out.
- Smoke is a blocker in `shotPath`. The former +2 on the die near smoke is gone for direct fire and remains for arcing missiles.
- Follow up: balance of three traps per three rounds, and of laser strikes against heroes, with real players. No database changes required.
