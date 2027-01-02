# Iron Front v0.64 ability audit

The audit covers every ability in the game's registry: 86 abilities on troops, heroes, vehicles, summons and controllable wildlife. All 86 pass the rules test. All 62 that need a player action also pass with real taps on a 390 px screen and with a mouse on desktop.

## Why cooldowns started with no effect

The highlighted hexes, the tap handler and the rule that ran the ability each decided separately what a legal target was. Where they disagreed, an order could be accepted, spend its action and cooldown, and change nothing. One shared check, `abilityIssue` in `game.js`, now answers all of them. It runs before anything is spent and before an online order is sent. The server runs the same check.

## Defects found and repaired

| Ability | Before | Now |
|---|---|---|
| Bazooka, Motor Rocket | Could be fired at empty ground, spending the cooldown | Need a visible enemy, a structure or disturbed earth |
| Motor Rocket | Could target Tom, who is immune to it | Refused with a reason |
| Burning Fear | Could be used with no visible enemy adjacent | Refused, nothing spent |
| Cloaking Aura | Could be used with no ally on foot adjacent | Refused, nothing spent |
| Cloaking Aura | Did not conceal Gurkhas in mixed campaign armies | Conceals them |
| Enemy Eyes | Ignored a tap on the hex and only accepted the model | Both work |
| Dual Shell | Tapping an enemy model left Confirm disabled | Confirm works |
| Fire Squad | The order was discarded after Birendra had fired | Works before or after his shot |
| Ammo Station | The +1 bonus skipped the Gunslinger, Gulag and APC volleys | Applies once per attack |
| Timber Clearance and other scars | Cleared or scorched ground blocked later building | Building allowed |
| Sandbag Barricade | Accepted an edge that already had sandbags | Refused |
| Suppressive Fire, Minigun, Shotgun | Could pick a buried unit over the one on the surface | Hit the surface unit |
| Reinforced Armour | Lost health permanently when combined with Māori Rage | Bonuses add and expire separately |
| Swoop | Highlighted hexes with no valid target | Highlights real targets |
| Wildlife turn | A Yeti or crocodile killing the last troop froze the battle with “Neutral turn incomplete” | The battle ends normally |

## Rules left as they were

- A legal attack that misses still spends its action and cooldown.
- Area attacks such as grenades, Minigun, Molotov, Tornado, Detonation and Airstrike may be fired blind at a hex where hidden troops might be. That spends the cooldown even if nobody is there.
- Personnel Scan reveals troops, not mines.
- Māori Rage and Let Them Bleed may be used with nobody adjacent because the aura moves with the hero.
- No damage, range, cost or cooldown value changed. The Ammo Station and Reinforced Armour repairs can still shift some fights.

## Verification matrix

“Rules” runs the ability in the real engine and checks what changed on the board. “Touch and mouse” completes it through the interface on both screen types. Passives have no button.

| Unit | Faction | Ability | Type | Cooldown | Confirmed effect | Rules | Touch and mouse |
|---|---|---|---|---|---|---|---|
| Assault | All | Grenade Throw | Offensive | 3 | 2 HP centre, 1 HP ring, friendly fire, miss on 1–2 spends the throw | PASS | PASS |
| Assault | All | Barbed Wire | Defensive | 3 | Troops of both sides lose 1 HP, a tank pays +2 MP and crushes it | PASS | PASS |
| Assault | All | Shotgun Spree | Offensive | 2 | Three hexes within 4, 1 HP per hit for troops, allies and vehicles | PASS | PASS |
| Medic | All | Healing Aura | Support | 2 | Exactly one wounded ally on foot within 3 gains 1 HP, nothing is built | PASS | PASS |
| Medic | All | Smoke Screen | Defensive | 3 | Three smoke hexes, no shot passes in either direction | PASS | PASS |
| Medic | All | Bear Trap | Defensive | 3 | Three hidden traps with three gaps, 1 HP, immobile through the next movement | PASS | PASS |
| Engineer | All | Bazooka | Offensive | 2 | 3 HP to vehicles, 2 HP to troops, empty ground refused | PASS | PASS |
| Engineer | All | Vehicle Barricade | Defensive | 3 | Three hexes block vehicles, troops pass | PASS | PASS |
| Engineer | All | Repair Aura | Support | 2 | Exactly one damaged vehicle within 3 gains 1 HP, troops refused | PASS | PASS |
| Recon | All | Laser Pointer | Offensive | 4 | One hex within 10: 5–6 deals 2 HP, 3–4 deals 1 HP, 1–2 lands beside it | PASS | PASS |
| Recon | All | Invisibility Aura | Defensive | 7 | Scout and one companion hidden for three rounds, firing reveals both | PASS | PASS |
| Recon | All | Explosive Tripwire | Defensive | 4 | Hidden, 3 HP to troops, 1 HP to vehicles, used once | PASS | PASS |
| Boris | Russia | Minigun Barrage | Offensive | 3 | Three connected hexes, independent rolls | PASS | PASS |
| Boris | Russia | Timber Clearance | Support | — | Tree removed for good, hex can be entered and built on | PASS | PASS |
| Boris | Russia | Russian Nuke | Offensive | 3 | Five irradiated hexes, infantry eliminated, vehicles −2, once per battle | PASS | PASS |
| Tom | USA | Ghost Operative | Passive | 3 | Vehicles cannot target Tom, shells and infantry still can | PASS | Automatic |
| Tom | USA | Vehicle Sabotage | Offensive | 3 | 2 HP and immobile for the next round only | PASS | PASS |
| Tom | USA | Precision Sniper | Offensive | 2 | Guaranteed 1 HP to a visible troop | PASS | PASS |
| Manaia | New Zealand | Māori Rage | Support | 4 | Adjacent ally gains 1 HP and attack, lost on leaving | PASS | PASS |
| Manaia | New Zealand | Kiwi Endurance | Passive | 4 | Passes trees and rocks, swims at half speed | PASS | Automatic |
| Manaia | New Zealand | Enemy Eyes | Support | 4 | Tracked enemy reveals the hidden scout for two rounds, tapping its hex also works | PASS | PASS |
| Birendra | Nepal | I Am Groot | Passive | — | Hides in trees until an enemy is adjacent | PASS | Automatic |
| Birendra | Nepal | Toughen Up | Passive | — | Automatic +1 temporary HP while adjacent | PASS | Automatic |
| Birendra | Nepal | Fire Squad | Support | 3 | Ally acts again, available after Birendra has fired | PASS | PASS |
| Kaleo | Solomon Islands | Island Hopper | Passive | — | Swims, hides underwater, fires from water and is then exposed | PASS | Automatic |
| Kaleo | Solomon Islands | Shark Summon | Summoning | 5 | Controllable shark in water, one at a time | PASS | PASS |
| Kaleo | Solomon Islands | Shark Swimmer | Movement | — | Pairs, swims together on pooled movement and separates | PASS | PASS |
| Temüjin | Mongolia | Summon Ghost Rider | Summoning | 5 | Controllable spirit, one at a time | PASS | PASS |
| Temüjin | Mongolia | Engine Lance | Offensive | 4 | Charges, 4 HP on a 6, returns to the chosen hex | PASS | PASS |
| Temüjin | Mongolia | Burning Fear | Offensive | 4 | 1 HP, forced retreat and suppression, refused with nobody adjacent | PASS | PASS |
| Maxim | Russia | Sandbag Deployment | Defensive | 3 | Five connected wall edges | PASS | PASS |
| Maxim | Russia | Let Them Bleed | Support | 4 | Adjacent ally gains +1 attack and defence on both sides of a duel | PASS | PASS |
| Maxim | Russia | Last Stand | Support | 3 | Maxim falls, the tank returns at 8 HP and acts next round | PASS | PASS |
| Jack | USA | Airstrike | Offensive | 4 | 2 HP and a permanent crater | PASS | PASS |
| Jack | USA | Recon Drone | Summoning | 4 | Drone created, controllable and reveals a cloaked scout | PASS | PASS |
| Jack | USA | Medic Transfer | Support | 1 | Moves 1 HP from Jack to the injured ally | PASS | PASS |
| Jackson | New Zealand | Silent Hunter | Passive | 3 | Unseen until striking, guaranteed damage, retaliation and retreat | PASS | Automatic |
| Jackson | New Zealand | Cloaking Aura | Defensive | 5 | Two adjacent allies hidden and escorted, refused with nobody adjacent | PASS | PASS |
| Jackson | New Zealand | Anti-Personnel Mine | Offensive | 3 | 2 HP to the first enemy on foot, single use | PASS | PASS |
| Arjun | Nepal | I Am Groot | Passive | — | Hides in trees until an enemy is adjacent | PASS | Automatic |
| Arjun | Nepal | Kukris Tornado | Offensive | 3 | Rolls against every adjacent troop, vehicles unaffected | PASS | PASS |
| Arjun | Nepal | One With the Earth | Passive | — | Vehicles cannot target Arjun directly, area damage applies | PASS | Automatic |
| Tavita | Solomon Islands | Island Hopper | Passive | — | Swims, hides underwater, fires from water and is then exposed | PASS | Automatic |
| Tavita | Solomon Islands | Eyes of the Eagle | Summoning | 5 | Eagle created and reveals a cloaked scout within 5 | PASS | PASS |
| Tavita | Solomon Islands | Bunker Deployment | Defensive | 5 | 5 HP bunker, entrance follows rotation and admits troops | PASS | PASS |
| Baatar | Mongolia | Garden of Eden | Summoning | 4 | Hidden controllable snake | PASS | PASS |
| Baatar | Mongolia | Gaia's Nephew | Support | 5 | Controls the wolf on 4+, failure starts the recharge | PASS | PASS |
| Baatar | Mongolia | Like a Mole | Movement | 4 | Digs, tunnels, surfaces and only then recharges | PASS | PASS |
| Tank | All | Dual Shell Strike | Offensive | 3 | Two connected hexes take 2 HP, rotation changes the second hex | PASS | PASS |
| Tank | All | Reinforced Armour | Defensive | 3 | +1 temporary HP and +2 defence, both removed next round | PASS | PASS |
| Tank | All | Personnel Scan | Support | 4 | Reveals the cloaked scout, and trap within 10. Mines stay recon-only by design | PASS | PASS |
| Motorcycle | All | Off-Road Traversal | Passive | — | Crosses rocks and cannot stop on them | PASS | Automatic |
| Motorcycle | All | Drive-by Attack | Movement | 3 | Hits for 1 HP, then rides on with the remaining movement | PASS | PASS |
| Motorcycle | All | Motor Rocket | Offensive | 3 | 2 HP rocket, empty ground and vehicle-proof heroes refused | PASS | PASS |
| Recon Drone | Summon or wildlife | Diving Detonation | Offensive | — | 2 HP to troops, 1 HP to vehicles, drone lost | PASS | PASS |
| Gunslinger | USA | Split Shot | Offensive | 2 | One shot at each of two targets | PASS | PASS |
| Gunslinger | USA | That's Not a Knife | Offensive | 3 | Lunges to the chosen hex and deals 2 HP | PASS | PASS |
| Gunslinger | USA | Duck and Cover | Passive | — | Survives one lethal hit at 1 HP, not a second | PASS | Automatic |
| Toa | New Zealand | All on Me | Defensive | 3 | The shot at the Medic costs the Toa 1 HP | PASS | PASS |
| Toa | New Zealand | I'll Eat You | Offensive | 2 | Removes a 1 HP enemy and restores 1 HP | PASS | PASS |
| Toa | New Zealand | Māui's Hook | Offensive | 3 | Pulls the target next to him and deals 2 HP | PASS | PASS |
| Oil Raider | Madagascar | Double or Nothing | Offensive | 3 | Empties a full barrel into six burning hexes: 2 HP to friend and foe | PASS | PASS |
| Oil Raider | Madagascar | Molotov Cocktail | Offensive | 2 | 1 HP and three burning hexes for two rounds at range 5 | PASS | PASS |
| Oil Raider | Madagascar | Baptism of Fire | Passive | — | No fire damage and 1 HP per separate fire | PASS | Automatic |
| Baobab Guardian | Madagascar | Bound in Earth | Offensive | 4 | Holds a vehicle for the battle on 2+ | PASS | PASS |
| Baobab Guardian | Madagascar | One with Nature | Defensive | 3 | Grows a baobab on his own hex and hides beyond two hexes | PASS | PASS |
| Baobab Guardian | Madagascar | Roots of Evil | Defensive | 4 | Seven rooted hexes cost 2 movement each | PASS | PASS |
| Kitana | Madagascar | I Like to Move It | Passive | — | A 4+ avoids the hit and moves her one hex | PASS | Automatic |
| Kitana | Madagascar | Jungle Frenzy | Offensive | 4 | Turns infantry on its own army without damage | PASS | PASS |
| Kitana | Madagascar | Guess Who Joined the Party! | Summoning | 2 | Summons one lemur beside her | PASS | PASS |
| Ring-tailed Lemur | Summon or wildlife | Vehicle Sabotage | Offensive | — | Stops a vehicle for two rounds, then goes wild | PASS | PASS |
| Ring-tailed Lemur | Summon or wildlife | Infantry Harassment | Offensive | — | 1 HP and the next combat action, then goes wild | PASS | PASS |
| Ring-tailed Lemur | Summon or wildlife | Monkey Reflexes | Passive | — | Two dice: only two results of 1–3 let the hit through | PASS | Automatic |
| Gulag Warrior | Russia | Molotov Cocktail | Offensive | 4 | Fire lasts three rounds, burns occupants 1 HP and clears trees | PASS | PASS |
| Gulag Warrior | Russia | Rage | Offensive | 3 | Three melee swings for up to 3 HP | PASS | PASS |
| Gulag Warrior | Russia | Armour-Piercing Bullets | Offensive | 3 | 3 HP to a vehicle, troops refused | PASS | PASS |
| Amphibious APC | All | Amphibious | Passive | — | Enters water for 2 MP | PASS | Automatic |
| Amphibious APC | All | Troop Transport | Movement | — | Boards, travels with the APC and unloads | PASS | PASS |
| Amphibious APC | All | Suppressive Fire | Offensive | 3 | Three-hex line, 1 HP per occupant, passengers shielded by their transport | PASS | PASS |
| Gurkha | Nepal | I Am Groot | Passive | — | Hides in trees until an enemy is adjacent | PASS | Automatic |
| Gurkha | Nepal | Mountain Born | Passive | — | Stands on rocks for 1 MP | PASS | Automatic |
| Gurkha | Nepal | Solid as a Rock | Passive | — | Targetable disguise dropped by attacking. Rock model covered in Chromium | PASS | Automatic |
| Yeti | Summon or wildlife | Primal Instinct | Passive | — | Neutral activation hunts a cloaked troop within 5 | PASS | Automatic |
| Yeti | Wildlife | Maul | Offensive | — | Three claw swings, 2 HP each | PASS | PASS |
| Yeti | Wildlife | Rock On! | Offensive | 3 | Throws a rock from its own or an adjacent hex, range 7, 3 HP. The rock is gone | PASS | PASS |
| Yeti | Wildlife | The Final Roar | Offensive | 5 | Enemies within 5 flee to 6 or more hexes away. No damage | PASS | PASS |
| Yeti | Wildlife | Enraged | Movement | 4 | Movement 7 for two rounds | PASS | PASS |
| Yeti | Summon or wildlife | Mountain Beast | Passive | — | Climbs rocks | PASS | Automatic |
| Island Raider | Solomon Islands | Island Hopper | Passive | — | Swims, hides underwater, fires from water and is then exposed | PASS | Automatic |
| Island Raider | Solomon Islands | Drowning | Offensive | 3 | Eliminates an adjacent swimmer, only from water | PASS | PASS |
| Island Raider | Solomon Islands | Sabotage | Offensive | 3 | 2 HP and immobile next round | PASS | PASS |
| Reef Shark | Summon | Shark Bite | Offensive | — | 3 HP, shark lost | PASS | PASS |
| Reef Shark | Summon | Swarming Bomb | Offensive | — | 3 HP to a hull in the water within 5, shark lost | PASS | PASS |
| Sea Eagle | Summon or wildlife | Swoop Attack | Offensive | — | 2 HP to a troop within 3, eagle departs | PASS | PASS |
| Saltwater Crocodile | Wildlife | Bite | Offensive | — | 2 HP | PASS | PASS |
| Saltwater Crocodile | Wildlife | Death Roll | Offensive | 3 | 3 HP to infantry and heroes, 1 HP to vehicles | PASS | PASS |
| Saltwater Crocodile | Wildlife | Tail Slap | Offensive | 3 | Disables a hull in the water through the next round | PASS | PASS |
| Saltwater Crocodile | Wildlife | Feeding Frenzy | Movement | 3 | Swims 9 for one round | PASS | PASS |
| Steppe Rider | Mongolia | Triple Threat | Offensive | 3 | Three arrows, 1 HP each on 4+, vehicles only | PASS | PASS |
| Steppe Rider | Mongolia | Like the Wind | Passive | — | Vehicles need a natural 6, nuclear strikes dodged | PASS | Automatic |
| Steppe Rider | Mongolia | No Obstacles | Passive | — | Fires across solid rock | PASS | Automatic |
| Ghost Rider | Summon or wildlife | Spectral Body | Passive | — | Ignores rifles and grenades, does not block movement | PASS | Automatic |
| Ghost Rider | Summon or wildlife | Spectral Scout | Passive | — | Reveals hidden troops within 5, not 6 | PASS | Automatic |
| Ghost Rider | Summon or wildlife | Possession | Offensive | — | Takes infantry on 5+, failure banishes and recharges | PASS | PASS |
| Venomous Snake | Summon or wildlife | Camouflage | Passive | — | Hidden until adjacent | PASS | Automatic |
| Venomous Snake | Summon or wildlife | Venomous Bite | Offensive | — | Lunge, 1 HP and a poison check next round | PASS | PASS |
| Leviathan | All | Satellite Freeze | Offensive | 4 | Freezes a line of three hexes through the next round | PASS | PASS |
| Leviathan | All | Rocket Barrage | Offensive | 3 | Six missiles, two hits per HP | PASS | PASS |
| Leviathan | All | Magnetic Pull | Offensive | 4 | Drags an enemy vehicle into water and sinks it | PASS | PASS |
| Armoured Assault Carrier | Landing force, free | Active Protection System | Passive | — | At sea, intercepts abilities, displacement and freezing. Basic attacks still hit | PASS | Automatic |
| Inferno Chameleon | Wildlife | Bite | Offensive | — | 2 HP to an adjacent unit | PASS | Neutral turn |
| Inferno Chameleon | Wildlife | Invisibility | Passive | — | Hidden beyond five hexes until it attacks | PASS | Automatic |
| Inferno Chameleon | Wildlife | Fire Spit | Offensive | 2 | 2 HP at range 3 | PASS | Neutral turn |
| Inferno Chameleon | Wildlife | Tongue Snatch | Offensive | 3 | Pulls infantry up to two hexes on 5+ | PASS | Neutral turn |
| Any infantry | Chameleon Adaptation | Invisibility | Defensive | — | Hidden beyond five hexes until the unit attacks | PASS | Button |
| Steppe Wolf | Wildlife | Bite | Offensive | — | 1 HP | PASS | PASS |
| Steppe Wolf | Wildlife | Pack Mentality | Passive | — | +1 maximum HP per packmate within 3 | PASS | Automatic |
| Steppe Wolf | Wildlife | Call of the Wild | Summoning | 5, shared | A new wolf within 3, three at most | PASS | Neutral turn |
| Steppe Wolf | Wildlife | The Hunt Is On | Offensive | 4, shared | Three wolves run to three hexes and bite once each | PASS | Neutral turn |
| Mongolian Death Worm | Wildlife | Eruption | Offensive | — | 3 HP | PASS | PASS |
| Mongolian Death Worm | Wildlife | It’s Dinner! | Offensive | 3 | Tunnels 5 more hexes, eliminates on 5+ | PASS | PASS |
| Mongolian Death Worm | Wildlife | Poison Spitter | Offensive | 2 | Triangle at range 6, 1 HP to everyone in it | PASS | PASS |
| Mongolian Death Worm | Wildlife | Vulnerability to Fire | Passive | — | Fire damage doubled once per event | PASS | Automatic |
| Angry Gaggle | Wildlife | Honk of Doom | Offensive | 4 | Enemies within 3 cannot attack in their next combat phase | PASS | PASS |
| Angry Gaggle | Wildlife | Duck, Duck, GOOSE! | Offensive | 3 | Flies 10 hexes, 2 HP on foot, 1 HP to vehicles | PASS | PASS |
| Angry Gaggle | Wildlife | Green Poop | Support | 4 | Three hexes cost 3 movement for three rounds | PASS | PASS |
| Polar Bear | Wildlife | Maul | Offensive | — | Locks on within 8 until the quarry is dead. 3 HP, 1 HP to vehicles | PASS | PASS |
| Polar Bear | Wildlife | Stunning Roar | Offensive | 4 | Everyone within 5 cannot move in the next movement phase | PASS | PASS |
| Polar Bear | Wildlife | The Wrath of Bear | Offensive | 3 | 3 HP to an adjacent vehicle | PASS | PASS |
| Giant Anaconda | Wildlife | Squeeze of Death | Offensive | 3 | 2 HP at once and every round, both held | PASS | PASS |
| Giant Anaconda | Wildlife | Jungle Ghost | Passive | — | Invisible in cover beyond two hexes until it attacks | PASS | Automatic |
| Giant Anaconda | Wildlife | Crushing Coil | Offensive | 4 | 3 HP to a vehicle, disabled through the next round | PASS | PASS |
| Giant Moa | Wildlife | Mighty Kick | Offensive | 3 | 3 HP and up to three hexes back | PASS | PASS |
| Giant Moa | Wildlife | Stampede | Offensive | 4 | Line of up to seven hexes, 1 HP each | PASS | PASS |
| Giant Moa | Wildlife | Chicken Feed | Offensive | 3 | Eliminates a soldier with 2 HP or less | PASS | PASS |

Version 0.71 replaces the wildlife rows. The registry now holds 129 abilities. A hero who has tamed an animal gives the orders in the interface test.

## Repeat the audit

```sh
VERBOSE=1 node tests/abilities.js
python3 tests/ability_ui.py
python3 tests/ability_ui.py --desktop
node tests/reliability.js
node tests/wildlife.js
python3 tests/browser.py --wildlife-ui
```

`tests/abilities.js` fails if a new ability is registered without a test. `ABILITY_REPORT=path` writes the matrix data as JSON.
