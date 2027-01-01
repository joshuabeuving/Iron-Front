# Visual audit · Iron Front 18a294e

Audited before editing game code. The latest Wildlife, Toa and Madagascar work is present. The roster has 33 network slots. Two slots expand to 14 named heroes. All animal behaviour, party counts, siege transformations and orders belong to the existing simulation.

| Source | Models and states | Work to target |
|---|---|---|
| miniatures, heads | Assault, Medic, Engineer, Recon in Russia, USA, New Zealand, Nepal, Solomon Islands, Mongolia, Madagascar | Helmet profile, class silhouette, face contrast, webbing, boots, weapon and pack construction |
| miniatures | USA Gunslinger, Russian Gulag Warrior, Gurkha, Island Raider, Steppe Rider and horse | Hat and guns, restraints, mountain kit, marine rig, horse fittings |
| toa, malagasy-models | Toa, Oil Raider | Preserve taiaha, pounamu hook, cloak and oil pump rigs |
| heads, miniatures | Boris, Maxim, Tom, Jack, Manaia, Jackson, Birendra, Arjun, Kaleo, Tavita, Temüjin, Baatar | Distinctive dress, weapon details, poses and movement without breaking grips |
| malagasy-models | Baobab Guardian, Kitana, ring-tailed lemur including shoulder and independent forms | Bark and vine layers, cloth and braid details, common fur pattern |
| vehicles, miniatures | Tank, motorcycle with rider, APC, Recon Drone and burnt wrecks | Tank turret baked into hull, fixed tracks, missing suspension travel, vehicle markings |
| carrier, leviathan | Armoured Assault Carrier, Leviathan land, afloat and deployed | Existing ramp, tracks, APS, radar, braces, flotation, pods, freeze, magnets, laser. Improve deck equipment, locks and surface motion |
| miniatures | Ghost Rider, venomous snake, sea eagle, reef shark, Yeti | Transparent mount, articulated coils, wing and tail surfaces, fur |
| wildlife-models, chameleon | Wolves, crocodile, Death Worm, Angry Gaggle, polar bear, giant anaconda, giant moa, Inferno Chameleon | Existing species animation events and anatomy retained. Improve character details and group differentiation |
| environment, game | Arctic ice, Amazon falls and jungle, Aotearoa river and fences, Dutch tulips, bridges, barn, windmill and blades, Steppe sand and gers, Siege walls, gate, stairs, towers, courtyard, rubble, occupied houses and roofs | Faceted crowns, repetitive props, contact shadows, lighting and shore definition |
| highlands, archipelago | Himalayan peaks, terraces, prayer flags, stupa, pines, stone village, gorge, suspension bridges, Guadalcanal palms, mangrove, lagoon, huts, crossings, historical and built bunkers | Preserve map and interactive layers |
| madagascar, malagasy-models | Baobabs, roots, refinery, oil tanks, container stacks, warehouses, barrel stacks, drain indicators, tanker, wreckage, landing shore | Keep separate meshes for destructible and empty states |
| game, archipelago | Sandbags and crushed edges, barricades, traps, mines, objectives, flags, smoke, craters, radiation, fire, oil, ice, dirt, aura, poison, markers, disguises and health bars | Preserve picking, visibility and status anchoring. Avoid per-frame geometry |

## Rendering baseline

Three.js 0.170, ACES, perspective camera, hemisphere and directional PCF shadows. Modern uses packed local finish coordinates, indexed geometry per movable joint, terrain texture caching, instanced scenery and a separate orthographic preview renderer. Retro traces joint surfaces into voxels, uses pixel textures and a final screen pass. Weak spots include loss of fine markings, unbounded environment geometry cache, redundant per-frame shadow work, full silhouette draws on distant foliage and a fixed preview radius. Travel, species poses and transient event effects already run independently of authoritative state. Retain the underlying rigs. The gallery and benchmark should exercise these actual factories.
