// Core infantry: Assault, Medic, Engineer and Recon, in every culture.
// Every number of the class overhaul is here. Values marked * are provisional.
const recovery={radius:3,amount:1,cooldown:2} // * shared by both auras
export const core={
 wire:{damage:1,crush:2,cooldown:3},
 // Accuracy and damage are those of the old adjacent Shotgun Spree. Range is the Grenade's.
 spree:{range:4,center:2,side:3,cover:1,damage:1,cooldown:2}, // * one roll per hex, cover +1
 smoke:{range:4,cost:2,rounds:2,cooldown:3},
 traps:{cooldown:3},
 barricade:{cooldown:3},
 recovery:{
  healAura:{...recovery,kinds:['infantry','hero']},
  repairAura:{...recovery,kinds:['vehicle','amphibious','naval']} // * naval: Leviathan and Assault Carrier
 },
 laser:{range:10,cooldown:4,miss:2,partial:4,misplaced:2,glancing:1,direct:2}, // * D6: 1-2, 3-4, 5-6
 aura:{rounds:3,radius:1,cooldown:7},
 tripwire:{cooldown:4,foot:3,vehicle:1,sight:1,engineer:3} // * placed on an adjacent hex
}
export const ASSAULT=0,MEDIC=1,ENGINEER=2,RECON=3
export const standard=u=>u?.i>=ASSAULT&&u?.i<=RECON
// Deployables that hurt whoever walks in, and the ones an enemy has to find first.
export const concealed=['trap','mine','tripwire']
export const secretKeys=[5,'tripwire','Anti-Personnel Mine']
export const coreRows=[
 [0,'Assault','infantry',60,[6,3,2,3],12,[0,'wire',2],[3,core.wire.cooldown,core.spree.cooldown],['Grenade Throw','Barbed Wire','Shotgun Spree']],
 [1,'Medic','infantry',65,[6,2,2,3],8,['healAura',4,5],[recovery.cooldown,core.smoke.cooldown,core.traps.cooldown],['Healing Aura','Smoke Screen','Bear Trap']],
 [2,'Engineer','infantry',85,[5,3,2,3],8,[6,7,'repairAura'],[2,core.barricade.cooldown,recovery.cooldown],['Bazooka','Vehicle Barricade','Repair Aura']],
 [3,'Recon','infantry',80,[7,2,2,3],18,[9,10,'tripwire'],[core.laser.cooldown,core.aura.cooldown,core.tripwire.cooldown],['Laser Pointer','Invisibility Aura','Explosive Tripwire']]
]
export const coreRoles={
 Assault:'Frontline infantry for close-range attacks and defensive positions.',
 Medic:'Keeps infantry alive, blocks firing lanes with smoke and guards positions with traps.',
 Engineer:'Anti-vehicle specialist who repairs vehicles, blocks roads and finds tripwires.',
 Recon:'Long-range scout who calls in air strikes, hides allies and crosses water.'
}
export const coreBriefs={
 Assault:['On 3+, deals 2 HP to target hex and 1 HP to surrounding hexes.',
  `Permanent wire on an adjacent hex. All troops on foot lose ${core.wire.damage} HP on entry, yours too. Vehicles need +${core.wire.crush} MP to cross and destroy it.`,
  `Rotate a triangle of three hexes. One roll per hex: aimed hex ${core.spree.center}+, others ${core.spree.side}+, cover +${core.spree.cover}. Each hit deals ${core.spree.damage} HP, to vehicles and allies too. Needs a clear line of fire.`],
 Medic:[`Heal one wounded ally on foot within ${recovery.radius} by ${recovery.amount} HP. The aura moves with the Medic.`,
  `Rotate a line of three smoke hexes for two rounds. Nobody can aim into, out of or through smoke. Entering costs ${core.smoke.cost} MP in total for everyone.`,
  'Three traps on every other hex around the Medic. Rotate to choose which. Enemy infantry lose 1 HP and are immobilized through their next movement.'],
 Engineer:['On 3+, deals 3 HP to a visible vehicle or 2 HP to infantry with a clear line of fire.',
  'Three barricades side by side in front of the Engineer. They stop vehicles. Troops on foot walk through.',
  `Repair one damaged friendly vehicle within ${recovery.radius} by ${recovery.amount} HP, ships included. The aura moves with the Engineer.`],
 Recon:[`Mark one visible enemy or structure for a bomb. Shaky Hands D6: 1–${core.laser.miss} hits a random adjacent hex for ${core.laser.misplaced} HP, friend or foe. ${core.laser.miss+1}–${core.laser.partial} deals ${core.laser.glancing} HP, ${core.laser.partial+1}–6 deals ${core.laser.direct} HP. Needs a clear line of sight.`,
  `Hide with one adjacent ally on foot for up to ${core.aura.rounds} rounds, with movement reduced to 3. The ally moves along and stays hidden only while adjacent. Attacking, taking damage or entering water ends it.`,
  `Hidden on an adjacent hex. The first enemy to enter sets it off: ${core.tripwire.foot} HP to troops on foot, ${core.tripwire.vehicle} HP to vehicles. Enemies see it within ${core.tripwire.sight} hex, Engineers within ${core.tripwire.engineer}.`]
}
// Inherent, never one of the three abilities.
export const traits={
 [ENGINEER]:{name:'Tripwire Detection',text:`Spots hidden tripwires within ${core.tripwire.engineer} hexes. All other troops spot them within ${core.tripwire.sight}. Spotted tripwires cannot be disarmed.`},
 [RECON]:{name:'Swimming',text:'Crosses water for 2 movement points per hex. No shooting or abilities while in the water.'}
}
export const shaky=roll=>roll<=core.laser.miss?'misplaced':roll<=core.laser.partial?'glancing':'direct'

const svg=body=>'<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">'+body+'</svg>'
const fill=(d,c,s='#14191b')=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="1" stroke-linejoin="round"/>`
const line=(d,c,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const hex=(x,y,c,r=4.3)=>fill(Array.from({length:6},(_,j)=>(j?'L':'M')+(x+r*Math.sin(j*Math.PI/3)).toFixed(1)+' '+(y-r*Math.cos(j*Math.PI/3)).toFixed(1)).join('')+'z',c)
const rings=c=>`<circle cx="12" cy="12" r="10.300" fill="none" stroke="${c}" stroke-width="1.500" stroke-dasharray="3.200 2.200"/>`
export const coreIcons={
 0:svg(fill('M8 9h7.500l1.500 3.500-1.500 7.500H8.500L6.500 12.500z','#6f8a4e')+line('M7 12.500h9.500M7.500 16h8.500M11.800 9.500v10','#43572f',1.2)+fill('M9 5.500h5.500V9H9z','#c9d2d6')+line('M14.500 6.500c3 .3 4.500 2 4.800 5','#dfe5e8',1.7)+`<circle cx="7" cy="5.500" r="2.300" fill="none" stroke="#ffcf4a" stroke-width="1.500"/>`),
 6:svg(line('M3 19 18.500 6','#7f8f62',4.4)+line('M3 19 18.500 6','#a9ba86',1.4)+fill('M17 4.300l5-2.300-1.600 5.300-2 1.600-2.700-3.200z','#ff7a3c','#7a2b10')+line('M9 14.500l2 4M13 11l1.800 3.600','#dfe5e8',1.7)+line('M1 21.800l2-2M1 18.500h1.500M4.500 22.500v-1.500','#ffcf4a',1.5)),
 wire:svg(line('M1.500 13c2-6 5-6 7 0s5 6 7 0 5-6 7 0','#dfe5e8',1.7)+line('M1.500 11c2 6 5 6 7 0s5-6 7 0 5 6 7 0','#a9b4b9',1.7)+line('M4 6.500l2 2M6 6.500l-2 2M11 15.500l2 2M13 15.500l-2 2M18 6.500l2 2M20 6.500l-2 2','#ffcf4a',1.5)+line('M3 20V5M21 20V5','#8a5a33',1.8)),
 2:svg(hex(12,7.2,'#ff8a3c')+hex(7.900,14.4,'#ffb35c')+hex(16.100,14.4,'#ffb35c')+line('M12 22.500V19','#dfe5e8',2.4)),
 healAura:svg(rings('#8df0a8')+fill('M9.700 5.500h4.600v4.200h4.200v4.600h-4.200v4.200H9.700v-4.200H5.500V9.700h4.200z','#43c46a','#0e4a20')),
 4:svg(fill('M5 20a4 4 0 0 1-.5-8A5 5 0 0 1 10 6.500a5.500 5.500 0 0 1 9 3.500 4.500 4.500 0 0 1 0 10z','#c9d2d6')+line('M6 23h12','#8fa0a8',1.6)+line('M8 15c2-2 4 1 6-1s3 0 4-1','#7d8b92',1.5)),
 5:svg([0,2,4].map(j=>hex(12+7.400*Math.sin(j*Math.PI/3+Math.PI/6),12-7.400*Math.cos(j*Math.PI/3+Math.PI/6),'#ffb35c',3.9)).join('')+[1,3,5].map(j=>hex(12+7.400*Math.sin(j*Math.PI/3+Math.PI/6),12-7.400*Math.cos(j*Math.PI/3+Math.PI/6),'#33423a',3.9)).join('')+hex(12,12,'#7fd69a',3.6)),
 7:svg(line('M2.500 18 7.500 8M7.500 18 2.500 8M9.500 18l5-10M14.500 18l-5-10M16.500 18l5-10M21.500 18l-5-10','#cfd6d9',2.3)+line('M1.500 20.500h21','#ffcf4a',1.6)),
 repairAura:svg(rings('#8cc8ff')+fill('M17.800 7.300 15.500 9.600l-1.900-.4-.4-1.900 2.300-2.300a4.300 4.300 0 0 0-5.700 5.300L5 15.100a1.900 1.900 0 0 0 2.800 2.800l4.800-4.800a4.300 4.300 0 0 0 5.200-5.800z','#dfe5e8')),
 9:svg(line('M2 21 13 10','#ff3b30',2)+`<circle cx="16" cy="7.500" r="5.200" fill="none" stroke="#ff3b30" stroke-width="1.600"/>`+line('M16 .8v3.400M16 10.800v3.400M9.300 7.500h3.400M19.300 7.500h3.400','#ffb0aa',1.6)+`<circle cx="16" cy="7.500" r="1.500" fill="#ff3b30"/>`),
 10:svg(rings('#c7a6ff')+`<circle cx="8.800" cy="8.700" r="2.500" fill="#c7a6ff"/>`+fill('M5 18c0-4 1.600-6 3.800-6s3.800 2 3.800 6z','#c7a6ff')+`<circle cx="15.700" cy="9.700" r="2.200" fill="none" stroke="#e6dbff" stroke-width="1.300" stroke-dasharray="1.700 1.300"/>`+`<path d="M12.800 18c0-3.400 1.200-5.300 2.900-5.300s3.300 1.900 3.300 5.300z" fill="none" stroke="#e6dbff" stroke-width="1.300" stroke-dasharray="1.700 1.300"/>`),
 tripwire:svg(line('M3 21v-8M21 21v-8','#8a5a33',2.2)+line('M3 15.500h18','#ff5f4d',1.3)+fill('M12 1.500l1.800 4.300 4.500-1.300-2.300 4.100 3.500 2.900-4.500.5-3 0-4.500-.5 3.500-2.900L8.700 4.500l1.500 1.300z','#ffcf3f','#a63a12')+fill('M9.500 13.500h5v4.500h-5z','#4d5b3c')),
 passive:svg(`<circle cx="12" cy="12" r="9" fill="none" stroke="#c9d2d6" stroke-width="1.600"/><circle cx="12" cy="12" r="3" fill="#c9d2d6"/>`)
}
