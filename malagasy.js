// Madagascar as a playable faction. Append-only network slots.
// Every balance value of its three characters, the lemur and the fuel barrels is here.
export const MG='Madagascar',OIL_RAIDER=27,LEMUR=28
export const GUARDIAN='Baobab Guardian',QUEEN='Kitana'
export const malagasyFaction={territory:'MG',flag:'🇲🇬',flagAsset:'madagascar.svg',color:'#7d1f1c',homeland:'madagascar',
 heroes:[GUARDIAN,QUEEN],nativeHeroesOnly:true,specialist:OIL_RAIDER,recruitUnlock:[OIL_RAIDER],
 motto:"Masters of adaptation and deception, Madagascar's warriors turn the battlefield itself into a weapon. Fire, roots and unpredictable wildlife make every enemy advance a calculated risk.",
 doctrines:{defensive:'Rooted Ground',balanced:'Living Battlefield',aggressive:'Wildfire'}}
export const malagasy={
 raider:{cost:150,move:5,atk:3,def:3,hp:5,range:2,
  flame:{length:6,damage:2,rounds:2,cooldown:3},
  molotov:{range:5,damage:1,rounds:2,cooldown:2},
  fire:{perRound:3}},
 guardian:{cost:180,move:4,atk:4,def:4,hp:10,range:2,lashes:2,sight:2,
  bind:{range:10,success:2,cooldown:4},grow:{cooldown:3},roots:{cost:2,cooldown:4}},
 queen:{cost:180,move:7,atk:4,def:3,hp:6,range:4,katana:3,evade:4,
  frenzy:{range:4,rounds:2,cooldown:4},party:{cooldown:2}},
 lemur:{hp:2,move:5,dash:5,atk:1,def:2,evade:4,dice:2,sabotage:2,harass:1,wander:3}
}
const {raider,guardian,queen,lemur}=malagasy
export const isRaider=u=>u?.i===OIL_RAIDER,isLemur=u=>u?.i===LEMUR
export const isGuardian=u=>u?.name===GUARDIAN,isQueen=u=>u?.name===QUEEN
export const isMalagasy=u=>isRaider(u)||isGuardian(u)||isQueen(u)
// Fire and burning oil never hurt the Oil Raider. Everything else does.
export const fireproof=isRaider
// Light on its feet: each successful hit may miss after all.
export const elusive=u=>isQueen(u)||isLemur(u)
export const malagasyRows=[
 [OIL_RAIDER,'Oil Raider','infantry',raider.cost,[raider.move,raider.atk,raider.def,raider.hp],raider.range,
  ['extract','firebomb','baptism'],[raider.flame.cooldown,raider.molotov.cooldown,0],['Double or Nothing','Molotov Cocktail','Baptism of Fire']],
 [LEMUR,'Ring-tailed Lemur','critter',0,[lemur.move,lemur.atk,lemur.def,lemur.hp],1,
  ['gremlin','harass','reflexes'],[0,0,0],['Vehicle Sabotage','Infantry Harassment','Monkey Reflexes']]
]
export const malagasyHeroes={
 [GUARDIAN]:{cost:guardian.cost,move:guardian.move,atk:guardian.atk,def:guardian.def,hp:guardian.hp,range:guardian.range,
  keys:['bind','grow','roots'],cool:[guardian.bind.cooldown,guardian.grow.cooldown,guardian.roots.cooldown]},
 [QUEEN]:{cost:queen.cost,move:queen.move,atk:queen.atk,def:queen.def,hp:queen.hp,range:queen.range,
  keys:['evade','frenzy','party'],cool:[0,queen.frenzy.cooldown,queen.party.cooldown]}
}
export const malagasySkills={
 [GUARDIAN]:['Bound in Earth','One with Nature','Roots of Evil'],
 [QUEEN]:['I Like to Move It','Jungle Frenzy','Guess Who Joined the Party!']
}
export const malagasyBriefs={
 [OIL_RAIDER]:['Fire specialist · Flamethrower with a reach of '+raider.range+' hexes, 1 HP.',
  'Stand next to a full oil barrel, drain it and burn a straight line of '+raider.flame.length+' hexes in any of six directions. '+raider.flame.damage+' HP to every unit in it, friends included. Burns vegetation, sets off barrels and leaves fire for '+raider.flame.rounds+' rounds. The empty barrel stays as cover.',
  'Throw a bottle at three connected hexes. 1 HP to everyone there, friends included, then fire for '+raider.molotov.rounds+' rounds. Entering fire costs 1 HP. Burns vegetation and sets off barrels.',
  'Fire never harms the Oil Raider. Each separate fire he meets restores 1 HP, once per fire, up to '+raider.fire.perRound+' HP a round and never above '+raider.hp+'. Bullets, blades and other explosives still hurt.'],
 [LEMUR]:['Small, quick and nobody can tell whose it is. Move 5, then in combat move 5 more and act once.',
  'Run up to a vehicle and pull its wires. No damage. It can neither move nor fight for '+lemur.sabotage+' full rounds. The lemur then turns neutral.',
  'Jump at an infantry unit or hero for '+lemur.harass+' HP. The target loses its next combat action. The lemur then turns neutral.',
  'On every successful hit roll two dice. Any 4 or higher dodges to a free adjacent hex. Fire, explosions of barrels and tank tracks cannot be dodged.'],
 [GUARDIAN]:['Warrior in baobab bark armour. Two vine whips with a reach of '+guardian.range+' hexes, 1 HP each, at one enemy or two.',
  'On '+guardian.bind.success+'+ roots hold one enemy land vehicle in place for the rest of the battle. It keeps its weapons and its turret.',
  'Hidden on any tree hex until an enemy comes within '+guardian.sight+' hexes. Attacking reveals him for the rest of the round. Use this to grow a baobab on his own hex. Tanks can still crush him.',
  'Anywhere on the map: roots cover a hex and its six neighbours until burned. Each rooted hex costs every land unit '+guardian.roots.cost+' movement. The Guardian walks through freely.'],
 [QUEEN]:['The Lemur Queen · Katana for '+queen.katana+' HP next to her, blowpipe for 1 HP within '+queen.range+'. One weapon per action.',
  'On every successful hit roll a die. '+queen.evade+' or higher dodges it completely and moves her to a free adjacent hex. Fire, barrel explosions and tank tracks cannot be dodged.',
  'A dart turns one enemy infantry unit against its own side for '+queen.frenzy.rounds+' rounds. Heroes, vehicles and wildlife are immune. One target at a time.',
  'Call a ring-tailed lemur onto an adjacent hex. You control one at a time. It can act from the next round.']
}

// Drawn symbols, so every device shows the same ones.
const svg=body=>'<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" style="display:block">'+body+'</svg>'
const flame=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-6c2.600 2.600 4.300 4.500 4.300 7.300A4.300 4.300 0 0 1 0 6a4.300 4.300 0 0 1-4.300-4.700c0-1.500.7-2.600 1.700-3.600.2 1.200.7 1.900 1.500 2.300C-1.500-2.200-1-4.300 0-6z" fill="#ff7a1c" stroke="#5e1605" stroke-width=".9"/><path d="M0-1c1.200 1.300 2 2.200 2 3.500A2 2 0 0 1 0 4.600a2 2 0 0 1-2-2.100C-2 1.200-1.100.3 0-1z" fill="#ffe06a"/></g>`
const face='<path d="M4.500 3.500 8 7M19.500 3.500 16 7" stroke="#8f959a" stroke-width="4.400" stroke-linecap="round"/><path d="M12 5c4.500 0 7 3 7 6.600 0 4.800-3.600 9.400-7 9.400s-7-4.600-7-9.400C5 8 7.500 5 12 5z" fill="#d9dcda" stroke="#22282a" stroke-width="1"/><ellipse cx="8.700" cy="11.200" rx="2.500" ry="3" fill="#1c2123"/><ellipse cx="15.300" cy="11.200" rx="2.500" ry="3" fill="#1c2123"/><circle cx="8.900" cy="11.200" r="1.500" fill="#ffab1f"/><circle cx="15.100" cy="11.200" r="1.500" fill="#ffab1f"/><circle cx="8.900" cy="11.200" r=".65"/><circle cx="15.100" cy="11.200" r=".65"/><path d="M12 14.500c1.600 0 2.600 1.500 2.600 3S13.400 20 12 20s-2.600-1-2.600-2.500 1-3 2.600-3z" fill="#1c2123"/>'
const hexes=[[12,12],[12,5],[12,19],[5.900,8.500],[18.100,8.500],[5.900,15.500],[18.100,15.500]].map(([x,y])=>`<path d="M${x-3.900} ${y}l1.950-3.400h3.900l1.950 3.400-1.950 3.400h-3.900z" fill="#3b2a18" stroke="#8a6334" stroke-width=".7"/><path d="M${x-2.300} ${y+1.300}q1.200-3 2.300-.6t2.300-1.700" fill="none" stroke="#9fd16a" stroke-width="1.150" stroke-linecap="round"/>`).join('')
export const malagasyIcons={
 extract:svg('<rect x="1.500" y="8" width="8.500" height="12.500" rx="1.300" fill="#c43a22" stroke="#3a0d06"/><path d="M1.500 11.500H10M1.500 17H10" stroke="#3a0d06"/><path d="M5.700 12.500 8 16H3.500z" fill="#ffcf3f"/><path d="M10 9.500h3.500" stroke="#d0d4d2" stroke-width="2"/><path d="M13 9.600C16 5.500 19.500 5 23 6.200c-1.700.8-1.500 2-.2 3.400-1.700 0-2 1.400-.4 3.200-3.900.9-7.200-.2-9.400-3.200z" fill="#ff8a1f" stroke="#6b1a05" stroke-width=".8"/><path d="M15 9.500c1.500-1.500 3.200-1.900 4.800-1.700-.8 1-.7 1.900 0 2.900-1.900.3-3.500-.1-4.800-1.200z" fill="#ffe27a"/>'),
 firebomb:svg('<path d="M9 9.500h5v2.300l2.300 2.600V21a1.500 1.500 0 0 1-1.500 1.500H8.200A1.500 1.500 0 0 1 6.700 21v-6.600L9 11.800z" fill="#3f8c5b" stroke="#0d2b19"/><path d="M7.300 16h8.400v5H7.300z" fill="#ffb42e"/><path d="M10 9.500 11 7l3-.5" stroke="#efe3c8" stroke-width="1.800" fill="none"/>'+flame(15.700,5.200,.78)),
 baptism:svg(flame(12,12,1.880)+'<path d="M10.300 10h3.400v3h3v3.400h-3v3h-3.400v-3h-3V13h3z" fill="#5fe07b" stroke="#0e4a20" stroke-width=".9"/>'),
 bind:svg('<rect x="1.500" y="9.500" width="21" height="9.500" rx="4.700" fill="#4a5256" stroke="#14191b" stroke-width="1.100"/><g fill="#a9b2b4" stroke="#14191b" stroke-width=".7"><circle cx="6.300" cy="14.300" r="2.500"/><circle cx="12" cy="14.300" r="2.500"/><circle cx="17.700" cy="14.300" r="2.500"/></g><path d="M3 23C3 15 5.500 8 9.500 5M9.500 23c-1-6 3-9 2.200-19M20.500 23c.5-7-3.300-10-2-17.500" fill="none" stroke="#3f2612" stroke-width="3.300" stroke-linecap="round"/><path d="M3 23C3 15 5.500 8 9.500 5M9.500 23c-1-6 3-9 2.200-19M20.500 23c.5-7-3.300-10-2-17.500" fill="none" stroke="#9a6b34" stroke-width="1.700" stroke-linecap="round"/>'),
 grow:svg('<path d="M8.700 22c.9-3.500.6-8-.3-11h7.200c-.9 3-1.200 7.500-.3 11z" fill="#8a5a33" stroke="#2e1a0b"/><path d="M9 11.500C7.500 8.500 5 8 3.500 6.500M12 11V5.500M15 11.500c1.500-3 4-3.500 5.500-5" stroke="#8a5a33" stroke-width="2" fill="none"/><g fill="#5fae4b" stroke="#16401a" stroke-width=".8"><ellipse cx="4.300" cy="5.200" rx="3.600" ry="2.200"/><ellipse cx="12" cy="4" rx="4.200" ry="2.500"/><ellipse cx="19.700" cy="5.200" rx="3.600" ry="2.200"/></g><g fill="#15201a" stroke="#d6e8cf" stroke-width=".6"><circle cx="12" cy="13.500" r="1.900"/><path d="M8.900 22c0-4 1.200-6 3.100-6s3.100 2 3.100 6z"/></g>'),
 roots:svg(hexes),
 evade:svg('<g fill="#fff" opacity=".35"><circle cx="5.500" cy="6.500" r="2"/><path d="M3.500 22 6 16l-1.800-6 4 .5L7 17l-.5 5z"/></g><g fill="#35d3c2" stroke="#0a3a36" stroke-width=".8"><circle cx="15.800" cy="4.500" r="2.500"/><path d="M12.500 8.200 17.500 7l2 4.800 3 1.200-.7 1.800-4.300-1.200-.8-1.800-1.200 3.200 3 3-.5 5.500h-2.200l-.2-4.300-3.300-2.700-2.300 5.300L6.500 21l3.200-8 .6-2.600-2.300 1.800-1.300-1.500z"/></g><path d="M1.500 12.500h4M1 15.500h3.500" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>'),
 frenzy:svg('<path d="M2 21.500 14.500 9" stroke="#e8dcc2" stroke-width="2.200" stroke-linecap="round"/><path d="M13 7.500 22.500 1.500 16.500 11z" fill="#b455ff" stroke="#35084f" stroke-width="1"/><path d="M2 21.500 1.500 16l3.500 1.500zM2 21.500 7.500 22 6 18.500z" fill="#c98bff" stroke="#35084f" stroke-width=".7"/><g fill="none" stroke="#d79bff" stroke-width="1.300" stroke-linecap="round"><path d="M6 9.500q2-3 4.500-1"/><path d="M15 18q3-.5 2-3.500"/></g><circle cx="4.500" cy="11.500" r="1" fill="#d79bff"/><circle cx="13.200" cy="20" r="1" fill="#d79bff"/>'),
 party:svg(face),
 reflexes:svg('<path d="M3 20.500C1 14 3.500 9.500 7.500 10.500" fill="none" stroke="#f2f2ee" stroke-width="3" stroke-linecap="round"/><path d="M3 20.500C1 14 3.500 9.500 7.500 10.500" fill="none" stroke="#1b2022" stroke-width="3" stroke-dasharray="1.800 2"/><path d="M7 10c3-2.500 7-3 10-1.500l-1 4.500c-3 .5-6 1.500-7.500 3z" fill="#9ba1a4" stroke="#22282a" stroke-width=".9"/><path d="m8.500 14-3 5M10.500 15l.5 5M15.500 12l4 3.500M16.500 10.500l5 1" stroke="#7f868a" stroke-width="1.900" stroke-linecap="round"/><circle cx="18.500" cy="6.500" r="3" fill="#dfe2e0" stroke="#22282a" stroke-width=".9"/><circle cx="19.300" cy="6.200" r="1" fill="#ffab1f" stroke="#111" stroke-width=".5"/><path d="m16.500 4-.8-2.500M20 3.700l.8-2.200" stroke="#9ba1a4" stroke-width="1.900" stroke-linecap="round"/>'),
 gremlin:svg('<g fill="#b9c0c2" stroke="#1a2022" stroke-width="1"><path d="M10.500 2h3l.5 2.700 2 .8 2.300-1.500 2.100 2.100-1.500 2.300.8 2 2.800.6v3l-2.800.5-.8 2 1.500 2.300-2.100 2.100-2.300-1.500-2 .8-.5 2.800h-3l-.5-2.800-2-.8-2.300 1.500-2.100-2.100 1.500-2.300-.8-2L1.500 14v-3l2.800-.6.8-2L3.600 6.100 5.700 4 8 5.500l2-.8z"/></g><circle cx="12" cy="12.500" r="3.500" fill="#20282b"/><path d="M14 1.500 9.500 9l4.500 1.500-5 12" fill="none" stroke="#e23c22" stroke-width="2" stroke-linejoin="bevel"/>'),
 harass:svg('<g fill="#6f7f57" stroke="#1b2314" stroke-width=".9"><path d="M2.500 22c0-5.500 1.500-8.500 5-8.500s5 3 5 8.500z"/><circle cx="7.500" cy="10.500" r="2.900"/><path d="M4 9.800a3.500 3.500 0 0 1 7 0z"/></g><g transform="translate(10.500 -1) scale(.56)">'+face+'</g><path d="M20 11c3 1.500 3 5 .5 7.500" fill="none" stroke="#f2f2ee" stroke-width="2.200" stroke-linecap="round"/><path d="M20 11c3 1.500 3 5 .5 7.500" fill="none" stroke="#1b2022" stroke-width="2.200" stroke-dasharray="1.500 1.700"/><path d="m13.500 11-2 2.500M16.500 11.500l-3.500 5" stroke="#8f959a" stroke-width="1.700" stroke-linecap="round"/>')
}

// ------------------------------------------------------------------ fuel dumps
// Oil barrels on every battlefield. Each entry mirrors its partner, so both armies have
// the same number at the same distance. Madagascar keeps the ones at its refineries.
import {barrels} from './greece.js'
export const dumps={greece:barrels,
 snow:[[13,3],[21,3],[11,8],[23,8],[12,22],[22,22]],
 grass:[[10,3],[24,3],[13,7],[21,7],[14,20],[20,20]],
 amazon:[[13,3],[21,3],[12,8],[22,8],[12,16],[22,16]],
 dutch:[[12,4],[22,4],[8,9],[26,9],[8,15],[26,15],[12,20],[22,20]],
 highlands:[[10,2],[24,2],[10,7],[24,7],[13,17],[21,17]],
 guadalcanal:[[6,3],[28,3],[6,17],[28,17],[17,7],[17,22]],
 steppe:[[12,3],[22,3],[13,9],[21,9],[12,21],[22,21]],
 // The citadel is attacked from one side: four stacks on the approach, two behind it.
 fort:[[9,7],[9,17],[10,10],[10,14],[25,8],[25,16]]
}
export const fuelled=(map,q,r)=>!!dumps[map]?.some(([a,b])=>a===q&&b===r)
