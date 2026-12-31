// Naval units. Every balance value of the Leviathan lives in this block.
// Append-only network slot, shared by all factions, including future ones.
export const LEVIATHAN=23
export const naval={
 cost:220,limit:1,hp:5,atk:4,def:4,
 land:5,water:6,
 laser:{range:5,damage:2},
 freeze:{range:6,rounds:1,cooldown:4},
 barrage:{range:6,missiles:6,hitsPerHP:2,cooldown:3},
 pull:{range:10,success:5,cooldown:4}
}
export const navalRows=[
 [LEVIATHAN,'Leviathan','naval',naval.cost,[Math.max(naval.land,naval.water),naval.atk,naval.def,naval.hp],naval.laser.range,
  ['freeze','barrage','pull'],[naval.freeze.cooldown,naval.barrage.cooldown,naval.pull.cooldown],['Satellite Freeze','Rocket Barrage','Magnetic Pull']]
]
export const isLeviathan=u=>u?.i===LEVIATHAN
// The state follows from the saved position and the deployment round, so a save can never contradict it.
export const form=(u,water)=>u.deployed?'deployed':water?'naval':'land'
export const barrageDamage=hits=>Math.floor(hits/naval.barrage.hitsPerHP)
export const deployWarning='Deployment is permanent. This unit cannot move again.'
export const navalBriefs=[
 'Amphibious siege platform. Drives '+naval.land+' hexes on land or sails '+naval.water+' on water, and changes form by itself at the shore. Unarmed until deployed. Deploy on water for one combat action: it never moves again, and can use its weapons from the next round. Laser Cannon: standard hit roll, '+naval.laser.damage+' HP, range '+naval.laser.range+', clear line of sight, no cooldown.',
 'Deployed only. An orbital satellite freezes a rotating line of three hexes. Every unit there, friend or foe, cannot move, attack or use abilities until the end of the next round. No damage. Needs no line of sight.',
 'Deployed only. Six missiles at one target, one hit roll each. Every '+naval.barrage.hitsPerHP+' hits deal 1 HP, up to 3 HP. Missiles arc over obstacles.',
 'Deployed only. On '+naval.pull.success+'+ drag an enemy vehicle that stands on land into the marked water hex. Vehicles that cannot swim are destroyed. Amphibious vehicles survive.'
]

// Battlefields without navigable water. New maps count as navigable unless listed here.
const dry={
 snow:'Arctic Outpost has no open water.',
 steppe:'Mongolian Steppe has no open water.',
 fort:'The Siege Citadel has no open water.'
}
export const dryReason=map=>Object.hasOwn(dry,map)?dry[map]+' Naval units cannot deploy here.':''
export const limited=i=>i===LEVIATHAN?naval.limit:Infinity
export const strandedRoster=(picks,map)=>!!picks?.[LEVIATHAN]&&!!dryReason(map)
