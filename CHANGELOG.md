# Iron Front v0.57

## Siege
- Pick the attacking army with 1,250 points or the defending army with 1,000. The host chooses the blue role before either player buys units.
- Use the western entrance or breach the dry stone perimeter. Infantry and heroes can reach battlements through stair towers inside the town. The gold courtyard covers seven hexes.
- To capture, control the courtyard at a round boundary and keep it uncontested through the next round. Defenders win at the end of round 15 if capture has failed. Elimination ends the battle immediately.
- Select Target structure to aim at an occupied fortification. Every tower, wall section and mill starts at 8 HP. Collapse kills the occupant and opens the ground to movement.
- AI considers routes through the gate and breaches, damaged defenses, the courtyard, and occupied firing positions.

## Dutch Tulip Fields
- Added a fourth map for Annihilation, Domination and Capture the Flag, with rows of instanced blooms, farmhouses, hedges, ditches, six bridges and a working windmill.
- The mill has a marked southern entrance. It grants the same +3 range as a tower. Walls grant +2.

## Miniatures and controls
- Updated the shared preview and battlefield models with articulated legs, equipment, faces and hero proportions. Motorcyclists have bent limbs, gloves and footrests.
- Added a north reset, elevated movement overlays, structural roll feedback, synchronized damage and appearance state, and placement previews for Maxim.
- Tanks clear fences and bushes along their paths. Ground rendering now batches hexes by texture, combines grid lines and caches terrain textures.

## v0.57 Ultra map and balance update

- Ultra is the default terrain quality. Balanced reduces foliage density, shadows and texture work. The setting is saved locally and does not change movement, obstacles or objectives.
- Added CC0 scanned surfaces and normal maps, continuous waterways with gravel banks, instanced trees, ridgelines beyond the playable area, and detailed farmhouses, defensive towers and windmill. Sources are listed in [terrain credits](terrain/CREDITS.md).
- Standard armies deploy in matching lanes around rows 12, 5 and 19. The AI accounts for detours to objectives, hunts for firing positions in late battles, and switches to combat when its last eligible flag carrier falls.
- Reinforced Armour grants one temporary HP. The unused point expires with the armour. Tanks prioritize shooting over repeated scans and defensive actions during duels.
- Fixed tulips growing through bridge decks, shots with a bazooka through buildings, an invalid wound-roll label on house hits, and flag height during elevated movement.
- Expanded Chromium tests for both graphics presets, army deployment, terrain persistence, all crossings, special abilities and temporary armour. Run `python tests/browser.py` for rules or `python tests/browser.py --balance` for seeded Domination and Siege simulations.

## v0.57 Ultra miniatures

- All four infantry classes and six named heroes now share the same articulated models in the army builder and on the battlefield. Look for Boris’s six-barrel minigun, Maxim’s peaked cap, Tom’s suppressed rifle, Jack’s rescue kit, Manaia’s shoulder plates and Jackson’s mere pounamu.
- Each battlefield supplies a camouflage palette, textured bases and a local finish on boots, tyres and tracks. Snow collects on Arctic units and dust settles on Siege armour. Team rings, gold hero rims and class markings remain visible.
- Reworked tank hulls, track links, sights and turret fittings. Destroyed tanks leave selectable burnt-out hulls for Maxim’s Last Stand. Motorcycle wheels roll and riders lean with the chassis. Recon drones have spinning rotors and a camera pod.
- Added closer pinch and wheel zoom, improved lighting in the rotatable previews, and kept weapons and hands together during movement. Stair climbs account for elevation. Bridge decks support models and selection markers. Tulips clear visible bases without exposing hidden units.
- Static parts are batched per joint. Balanced reduces model detail. Remote animation playback no longer sends an old game state back to the active player.
- Unit costs, combat stats and victory rules are unchanged.

## v0.57 · Unit finder and close combat

- The top-left counter shows your surviving units, including drones, garrisons and units that have already acted. Tap to select and center the next friendly unit without changing zoom or rotation. Repeated taps cycle through the army.
- In local multiplayer the counter follows the active side. In solo and online matches it stays with your army. During the opponent’s turn you can inspect your units without issuing orders.
- Boris now has 6 movement points, up from 3. He can keep pace with Assault and Medic units on open ground.
- Shotgun Spree hits the aimed adjacent hex on 2+ (5 in 6). Each side hex still hits on 3+ (4 in 6). Each hit deals 1 HP, including friendly fire. The dice panel and log show separate results for the aimed shot and each flank.
- On the map boundary, the shotgun spread stops at the edge instead of substituting an unrelated hex.
