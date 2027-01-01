# Iron Front · Miniature art update

Based on the Wildlife release at `18a294e`. This is a visual update within v0.71. The [model inventory](VISUAL_INVENTORY.md) covers the seven factions, all roster entries, their variants and the scenery examined before work began.

## What changed

- **Field miniatures** — Redesigned silhouettes and equipment for the four standard classes. Medic markings sit on the helmet and supplies, engineers carry tools, recon has foliage and optics, and assault has a heavier ammunition rig. National kits, specialists and all fourteen native heroes use joint-mounted details. Toa’s taiaha, woven belt, mantle, hook and cord, the Guardian’s bark layers, Kitana’s clothing and companion, and mounted tack have individual treatments. Faces, footwear, gloves and weapons share the same construction pipeline on cards and in battle.
- **Mechanical models** — The tank has separately moving hull, tracks, turret and gun slides. Added suspension and steering movement, motorcycle fittings, drone detail, APC propulsion, carrier ramp and deck detail, and Leviathan locks and barrel detail. Kept the existing passenger, transformation and fire-control events. Damaged vehicles have a local exhaust plume. Wrecks have separate voxel cache identities.
- **Wildlife** — Updated the fur, feathers, crests, scales, jaws and equipment of the Yeti, wolf, polar bear, moa, geese, crocodile, anaconda, worm, chameleon, lemur, shark, sea eagle and snake. Retained existing species rigs, attack events and health-driven flock size. Added eagle glides, wrist motion, shark roll and a pulsing chameleon throat. Swimming infantry use the unit's own skin colour and a stowed rifle.
- **World** — Map-specific light, atmosphere, material wear and painted highlights. Canopy wind, shadowed foliage, snow and dust, shaped shorelines, shallows and bow waves. Updated rock faces, fences, village joinery, ger details, fortifications, traps, supply kits, sandbags, oil facilities, drums and tanker rails. Fixed a palm construction bug that normalized the length vector before measuring it. Render-only additions stay with the destructible or concealed parent.
- **Motion and combat** — Individual breathing and recoil profiles, hit response, dismount settling, rotating tracks, steering and weapon recoil. Added a shared bounded buffer for sparks, impact debris and healing or poison flecks, laser charge and flash, reusable arc vertices and slack in the thrown hook rope. Existing actions still determine simulation timing and results.
- **Retro and previews** — Exposed faces merge only on the same plane and colour. Thin detail, moving joints and facial accents are preserved. Caches are bounded. The builder frames the swept model silhouette and checks the extended Leviathan. It renders idle motion on the inspected infantry card. The existing controls retain keyboard, touch and drag rotation.

## Rendering choices

Low, Balanced and Ultra work independently of Modern and Retro. Low turns off the shadow map, reduces resolution and omits exhaust. Modern uses local contact shading and baked colour variation. Water uses shader glints and shore colour rather than an extra reflected-camera pass. Reduced-motion preferences suppress the new idle, plume and camera-independent flourish effects. Existing gameplay animations continue. Static frames reuse the sun pass. Changes to visibility, position and board state invalidate it, with periodic refresh for moving details.

The update extends existing rigs. Some actions share attack and recovery poses, particularly rifle users. Reload and boarding sequences are not individually choreographed for every hero and transport. Idle preview motion is selective. Very thin details are simplified at distant Retro zoom. No new combat rules, faction balance, online schema, database or credentials were introduced.

## Performance

Chromium with SwiftShader, 800 × 600, Balanced, Aotearoa, same seed and 12 units. The harness waits for decoded terrain images, warms up three times, then measures seven draws with synchronous pixel readback. The values below are medians. These software GPU measurements describe this specific scene and exclude the game loop, networking and player input.

| Style | Before | Updated | Draw calls, stationary | Triangles, stationary |
|---|---:|---:|---:|---:|
| Modern | 863 ms | 740 ms | 1,242 → 366 | 457,369 → 223,975 |
| Retro | 433.4 ms | 219 ms | 967 → 399 | 1,507,698 → 496,188 |

A forced shadow refresh cost 876 draws and 418,201 triangles in Modern and 1,018 draws and 1,042,004 triangles in Retro. Retro refresh draw calls rose from 967. Moving units can require those refreshes every frame. Physical phone and desktop GPU frame rates remain unmeasured.

## Verification

- Production build and JavaScript syntax checks passed. The full `npm test` chain covered rules, AI, tactical recovery, storage, campaign settlement and database tests with local fixtures.
- Chromium checks passed for miniatures (167), effects and render-only state (36), wildlife (273), naval (309), Toa (30), Madagascar heroes (55) and graphics mode and picking (112). The latter exercised 266 model variants. Two additional touchscreen flows checked Nepal and Solomon Islands, including preview rotation, camera controls, selection and handoff.
- The local gallery check rendered 45 model entries, 3 wrecks, 9 battlefields and a deployables view in each style. The harness checks finite framing, WebGL errors and browser errors. It does not prove pixel-perfect clipping at every angle or every combination of concurrent abilities.
- Live database mutations, physical phones, sustained thermal tests and exhaustive peer animation playback are outside the measured coverage. Database settings were unchanged.

## Reproduction and files

After installing project dependencies, Chromium and Python Playwright, run `npm run build` then `python3 tests/gallery.py` and open the printed loopback address. Use the style, detail, model and nation selectors, yaw, pitch and zoom. Map views add scenery and tile selection. Run `python3 tests/gallery.py --check` for the sweep, `python3 tests/browser.py --model-art` for focused checks and `python3 tests/visual_benchmark.py capture` for field timings. The development gallery is excluded from production.

| Area | Files |
|---|---|
| Render integration | game.js, index.html, art-direction.js, performance-art.js, field-effects.js, finish.js, retro.js |
| People and creatures | miniatures.js, outfitter.js, heads.js, toa.js, wildlife-models.js, malagasy-models.js, chameleon.js |
| Vehicles | vehicles.js, carrier.js, leviathan.js |
| Environments | environment.js, highlands.js, archipelago.js, madagascar.js |
| QA | tests/browser.py, tests/model-art.js, tests/gallery.js, tests/gallery.py, tests/visual_benchmark.py |
| Documentation | VISUAL_INVENTORY.md, VISUAL_REPORT.md, DEVELOPMENT_PROGRESS.md |

The new visual assets are procedural. Existing faction artwork, terrain photographs, flags and victory images remain intact.
