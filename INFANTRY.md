# Core infantry, v0.73

All numbers live in `core` in [infantry.js](infantry.js). Both auras share one recovery system with one list of eligible unit kinds each.

| Class | Ability | Range | Cooldown | Effect |
|---|---|---|---|---|
| Assault | Grenade Throw | 4 | 3 | Unchanged. On 3+, 2 HP in the centre and 1 HP in all surrounding hexes |
| | Barbed Wire | 1 | 3 | On foot −1 HP on entry for both sides, the wire stays. Vehicles +2 MP, no damage, the wire is removed |
| | Shotgun Spree | 4 | 2 | Triangle of three hexes. One roll per hex, aimed 2+, others 3+, cover +1. 1 HP each, allies and vehicles too |
| Medic | Healing Aura | 3 | 2 | One wounded ally on foot, +1 HP. Also ends poison, as every heal does |
| | Smoke Screen | 4 | 3 | Line of three for two rounds. Blocks aimed fire in, out and through for everyone. Entry costs 2 MP in total |
| | Bear Trap | 1 | 3 | Three hidden traps on alternating hexes. 1 HP and no movement in the next movement phase |
| Engineer | Bazooka | 10 | 2 | Unchanged. On 3+, 3 HP to vehicles, 2 HP to troops |
| | Vehicle Barricade | 1 | 3 | Three hexes in an arc. Vehicles stop, troops pass |
| | Repair Aura | 3 | 2 | One damaged vehicle, amphibious vehicle or ship, +1 HP |
| | Passive | 3 | | Sees tripwires within 3, every other unit within 1 |
| Recon | Laser Pointer | 10 | 4 | D6: 1–2 random adjacent hex for 2 HP, 3–4 1 HP, 5–6 2 HP. Needs line of sight |
| | Invisibility Aura | 1 | 7 | Recon and one adjacent ally on foot, three rounds. Ends for the ally when it leaves, attacks or is hurt, and when the Recon attacks, dies or stops hiding |
| | Explosive Tripwire | 1 | 4 | Hidden. First enemy to enter: 3 HP on foot, 1 HP for vehicles, then gone |
| | Passive | | | Swimming, 2 MP per water hex. Proposed, not final |

## Provisional

Aura radius, amount and cooldown. Ships as repair patients. The roll per shotgun hex. The laser die. Tripwire range and cooldown. Flying units ignoring smoke. Choosing the direction of traps before placing them. Swimming as a passive.

## Rules kept as they were

- Own traps and tripwires never go off under own units.
- A unit that is pushed or dragged along the ground sets off traps, tripwires and wire like any other. The Leviathan's magnetic pull does not.
- Wild and tamed animals ignore wire and traps.
- Grenades and other indirect fire may land in smoke. Hand-to-hand fighting inside smoke is possible.
- The Engineer's free action Clear Obstacle does not remove wire or tripwires.
- Cloaked units are found within 5 hexes, or 10 by a tank scan.

## Hidden information

The server removes devices the viewer has not found, their effects, their log lines and the recharge of the abilities that place them. Nothing is refused, and no route changes, because of a device the player does not know about.
