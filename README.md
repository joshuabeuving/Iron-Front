# Iron Front v0.73 — Boots on the Ground

New abilities for Assault, Medic, Engineer and Recon in every army. See [INFANTRY.md](INFANTRY.md) and the [changelog](CHANGELOG.md).

# Iron Front v0.71 — Wildlife

Iron Front is a Three.js tactical strategy game with standalone solo and local matches, asynchronous online matches and two-sided strategic campaigns.

Mongolia brings the Steppe Rider, Temüjin and Baatar to standalone and campaign play. The wolf pack and the Death Worm both live on the Mongolian Steppe. See [the development report](MONGOLIA.md) for combat rules, persistence, test coverage and playtest assumptions.

The Naval tab in the army builder holds the Leviathan, an amphibious siege platform for every faction. All its costs, ranges and cooldowns are in the `naval` table at the top of `naval.js`. `leviathan.js` holds the model and its three forms.

Every battlefield except the citadel has its own animals: Polar Bear, Giant Moa, Giant Anaconda, Angry Gaggle, Yeti, Steppe Wolves with the Death Worm, Saltwater Crocodiles or the Inferno Chameleon. One switch on the battlefield screen, Wildlife ON or OFF, decides whether they are there. Species, homes, texts and every balance value are in `wildlife.js`, models and poses in `wildlife-models.js`, rules and AI in the wildlife section of `game.js`.

Madagascar — Black Gold is an amphibious invasion for any two factions. Its layout and the tables for the tanker, barrels, Domination start and burning oil are in `madagascar.js`. `carrier.js` and `chameleon.js` each hold the values and the models of the Armoured Assault Carrier and the Inferno Chameleon.

New Zealand’s infantry specialist is the Toa, a Māori warrior who draws attacks away from his comrades, pulls enemies in and finishes the wounded. `toa.js` holds his numbers, model, poses and symbols.

Madagascar is the seventh faction: the Oil Raider, the Baobab Guardian, Kitana and her ring-tailed lemurs. `malagasy.js` holds their numbers, texts, symbols and the barrel positions of every battlefield. `malagasy-models.js` holds their models and poses. `tests/faction_art.py` renders the faction's two pictures from those models.

Tap the Graphics mode button on the home screen, or the one in the corner of a battle, to switch between Modern and Retro RTS. The choice stays in this browser and never affects rules or saves. `retro.js` holds the second style and `tests/retro_art.py` redraws its pictures.

Version 0.64 checks every ability before spending an action or cooldown and gives all factions and battlefields matching picture cards. See the [ability audit](ABILITY_AUDIT.md) for repairs and the test result of each ability.

## Run locally

Use Node.js 22 or later. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3061/. The developer server runs the online APIs against a local PGlite database under `.local-db`. It applies both migrations at startup. The browser imports Three.js 0.170.0 from jsDelivr.

For Vercel and the existing Supabase project, follow [database setup](DATABASE.md). The static files alone support local play. Online play also needs the two server functions. Run `npm run build` to stage public game files. Keep the PostgreSQL connection string exclusively in the server environment.

## Saved games

- Open Online Multiplayer and enter exactly three digits. Share the PIN with your opponent. Save your private recovery code separately by tapping the seat indicator. Only share the PIN.
- Reopen a game from My Battles or My Campaigns. Battle and campaign PINs are independent. Wait for save confirmation before switching devices.
- Solo campaigns live in this browser on this origin. Clearing site data removes those campaigns and locally stored seat keys.
- Both online players can close the game between actions. The server resolves orders and neutral turns. A lost response retries the original order ID. Stale changes require reviewing the latest state.
- The USA currently fights at Amazon Frontier. Ordinary conquests unlock infantry. Native heroes remain tied to nationality. Total conquest starts the siege of Avalon.

## Verification

Run the following commands with Python Playwright and Chromium on PATH for the browser checks. The browser harness serves local Three.js and injects instrumentation into test responses only.

```sh
npm test
for f in *.js api/*.js server/*.js tests/*.js; do node --check "$f" || exit 1; done
for suite in steppe-ui rules expansion nepal miniatures pacific touch pacific-touch knife cards naval toa-ui malagasy-ui wildlife-ui; do
  python3 tests/browser.py --"$suite" || exit 1
done
python3 tests/ability_ui.py
python3 tests/ability_ui.py --desktop
python3 tests/selection.py
python3 tests/retro.py
```

Set `STYLE=retro` to run any of the browser suites in Retro RTS mode. `STYLE=mixed` gives the two players of `persistent.py` and `world.py` different modes.

`python3 tests/battlefield_art.py` renders the battlefield artwork again.

For persistent browser checks start a disposable development server in another shell with `IRON_TEST_DB="$(mktemp -d)/db" npm run dev`. Use a fresh database for repeated runs. `tests/naval_online.py` plays a naval battle between a Retro and a Modern client on the same server.

`python3 tests/browser.py --invasion` checks Madagascar in the browser and `tests/madagascar_online.py` plays a landing between two clients. `node tests/madagascar_ai.js` lets the computer play both sides through the server rules. `MATCHES`, `MODES`, `SHARD` and `GRACE` change the sample.

`node tests/malagasy.js` checks the Madagascar faction's rules, `node tests/malagasy_ai.js` lets the computer play it against other factions, and `tests/malagasy_online.py` plays it between two clients.

`python3 tests/browser.py --balance` plays computer-only matches. `SHARD=0/4` runs a quarter of them, `FLEET=1` puts a Leviathan in every army and `ONLY=madagascar` picks one battlefield.

```sh
TEST_URL=http://127.0.0.1:3061 TEST_PIN=000 python3 tests/persistent.py
TEST_URL=http://127.0.0.1:3061 TEST_PIN=000 python3 tests/world.py
```

See [development progress](DEVELOPMENT_PROGRESS.md) for verified runs and remaining checks. The historical PeerJS network tests target v0.60 and earlier.

## Credits and release history

See the [changelog](CHANGELOG.md), [terrain credits](terrain/CREDITS.md) and [world map license](WORLD-ATLAS-LICENSE.txt). Geographic paths derive from Natural Earth data via world-atlas. The old nested archive in repository history is obsolete.
