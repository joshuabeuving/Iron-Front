// The numeric slot is part of the original network protocol. Never renumber it.
// slot, identity, class, cost, move/attack/defence/HP, range, ability IDs, recharge, display names
import {GR,HOP,hellenic,greekRows,greekSkills,greekHeroes,lastStand} from './greece.js'
import {navalRows,limited} from './naval.js'
import {CHAMELEON,infernoRows,infernoBriefs} from './chameleon.js'
import {CARRIER,CARRIER_CAPACITY,isCarrier,carrierRows,carrierBriefs} from './carrier.js'
import {TOA,toa,toaRows,toaBriefs} from './toa.js'
import {MG,OIL_RAIDER,GUARDIAN,LEMUR,isLemur,isGuardian,malagasyFaction,malagasyRows,malagasyHeroes,malagasySkills,malagasyBriefs} from './malagasy.js'
import {YETI,SHARK,CROC,GAGGLE,BEAR,ANACONDA,wildRows,swims} from './wildlife.js'
import {MN,RIDER,GHOST,SNAKE,steppeRows,steppeHeroes,steppeFaction,warlord,hunter} from './steppe.js'
export {YETI,SHARK,CROC}
export const GURKHA=12,NEUTRAL=2
export const ISLANDS='Solomon Islands', RAIDER=14, EAGLE=16, DRONE=8
export const factions={
 Russia:{territory:'RU',flag:'🇷🇺',heroes:['Boris','Maxim'],specialist:10},
 USA:{territory:'US',flag:'🇺🇸',heroes:['Tom','Jack'],specialist:9},
 'New Zealand':{territory:'NZ',flag:'🇳🇿',heroes:['Manaia','Jackson'],specialist:TOA},
 Nepal:{territory:'NP',flag:'🇳🇵',heroes:['Birendra','Arjun'],specialist:GURKHA},
 [ISLANDS]:{territory:'SB',flag:'🇸🇧',flagAsset:'solomons.svg',color:'#118764',homeland:'guadalcanal',
   heroes:['Kaleo','Tavita'],nativeHeroesOnly:true,specialist:RAIDER,recruitUnlock:[RAIDER],
   doctrines:{defensive:'Island Fortress',balanced:'Coastal Patrol',aggressive:'Tidal Ambush'}},[MN]:steppeFaction,[MG]:malagasyFaction,[GR]:hellenic
}
const byFaction=key=>Object.fromEntries(Object.entries(factions).map(([name,v])=>[name,v[key]]))
export const flags=byFaction('flag'),names=byFaction('heroes')
export const hopper=u=>u?.i===RAIDER||u?.name==='Kaleo'||u?.name==='Tavita'
export const flying=u=>u?.i===DRONE||u?.i===EAGLE
export const summoned=u=>flying(u)||[SHARK,GHOST,SNAKE].includes(u?.i)
// A frenzied soldier fights for nobody, but still belongs to the army that brought it.
export const armyUnit=u=>(u.s!==NEUTRAL||!!u.frenzy)&&!!defs[u.i]?.persistent
export const originalNation=(i,f)=>({[HOP]:GR,[RIDER]:MN,[GHOST]:MN,[SNAKE]:MN,[RAIDER]:ISLANDS,[SHARK]:ISLANDS,[EAGLE]:ISLANDS,10:'Russia',[GURKHA]:'Nepal',[TOA]:'New Zealand',[OIL_RAIDER]:MG,[LEMUR]:MG,[DRONE]:'USA'})[i]??f
export const islandBriefs={
 'Island Raider':['Assault rifle and machete.','Swim at 2 MP and fire in water. Hidden underwater until detected or attacking this round. Native troops are safe from crocodiles.','From water, kill an adjacent visible enemy on foot in water or on a beach. 3 rounds.','Deal 2 HP to an adjacent vehicle and immobilize it next round. 3 rounds.'],
 Kaleo:['The Sea Hunter · Assault rifle and knife.','Swim at 2 MP and shoot submerged. Hidden until detected or attacking this round. Immune to crocodiles.','Summon one reef shark within 3 water hexes. Bite once for 3 HP and lose the shark. Available after 5 rounds.','In movement select the shark beside Kaleo or a Raider in water. Pool remaining points at 2 per step. Detach or switch without refunds.'],
 Tavita:['The Island Guardian · Light machine gun.','Swim at 2 MP and shoot submerged. Hidden until detected or attacking this round. Immune to crocodiles.',"Summon one Sanford’s sea eagle after 5 rounds. Reveal enemies and traps within 5. Evasive Flight requires a natural 6 to hit. Swoop once within 3 for 2 HP or collide with a drone.",'Build up to two 5 HP bunkers after 5 rounds. Rotate the entrance. One troop on foot gains +2 range. Occupants survive destruction.']
}
export const highlander=u=>u.i===GURKHA||u.name==='Birendra'||u.name==='Arjun'||isGuardian(u)
export const climbs=u=>u.i===GURKHA||u.i===YETI
export const directTarget=(u,v)=>!(vehicle(u)&&['Tom','Arjun'].includes(v.name))&&(u.name!=='Arjun'||foot(v))
export const mountainSkills={
 Birendra:['Mountain Commander · Rifle and kukri.','Occupy trees to hide until adjacent enemies spot you. Tanks crush tree occupants.','Adjacent infantry and heroes gain 1 temporary HP. Leaving removes the bonus.','Restore the action of a friendly troop on foot within 6 after it acts. Independent of shooting. 3 rounds.'],
 Arjun:['Himalayan Blade · Two melee dice. Infantry and heroes only.','Hide in trees until an enemy approaches. Tanks crush tree occupants.','Spin against adjacent enemy infantry and heroes, including concealed troops. Each D6 deals 1 on 3–5 or 2 on 6. 3 rounds.','Vehicles cannot directly target Arjun. Area damage and hazards still apply.'],
 Gurkha:['Mountain infantry · Assault rifle and kukri.','Occupy trees to hide until an enemy is adjacent. Tanks crush tree occupants.','Enter and stop on rocks for 1 movement point.','Enemies see a moving, targetable rock until adjacent or you attack. Restores next round.']
}
const rows=[...greekRows,...steppeRows,...wildRows,...navalRows,...infernoRows,...carrierRows,...toaRows,...malagasyRows,
 [RAIDER,'Island Raider','infantry',100,[7,4,3,4],10,['hopper','drown','sabotage'],[0,3,3],['Island Hopper','Drowning','Sabotage']],
 [EAGLE,'Sea Eagle','companion',0,[12,2,4,3],3,['swoop'],[0],['Swoop Attack']],
 [GURKHA,'Gurkha','infantry',95,[7,4,3,4],10,['tree','climb','disguise'],[0,0,0],['I Am Groot','Mountain Born','Solid as a Rock']],
 [0,'Assault','infantry',60,[6,3,2,3],12,[0,1,2],[3,3,2],['Grenade Throw','Sandbag Barricade','Shotgun Spree']],
 [1,'Medic','infantry',65,[6,2,2,3],8,[3,4,5],[4,3,3],['Field Hospital','Smoke Grenade','Bear Trap']],
 [2,'Engineer','infantry',85,[5,3,2,3],8,[6,7,8],[2,3,4],['Bazooka','Vehicle Barricade','Ammo Station']],
 [3,'Recon','infantry',80,[7,2,2,3],18,[9,10,11],[3,7,0],['Laser Pointer','Ghillie Suit','Swimming']],
 [4,'Hero 1','hero',150,[3,4,3,6],12,[],[],[]],
 [5,'Hero 2','hero',175,[4,4,3,6],12,[],[],[]],
 [6,'Tank','vehicle',260,[4,5,5,8],16,[18,19,20],[3,3,4],['Dual Shell Strike','Reinforced Armour','Personnel Scan']],
 [7,'Motorcycle','vehicle',90,[6,2,2,4],8,[21,22,23],[0,3,3],['Off-Road Traversal','Drive-by Attack','Motor Rocket']],
 [8,'Recon Drone','drone',0,[10,0,2,2],1,['detonate'],[0],['Diving Detonation']],
 [9,'Gunslinger','infantry',85,[7,3,2,3],5,['split','knife','duck'],[2,3,0],['Split Shot',"That's Not a Knife",'Duck and Cover']],
 [10,'Gulag Warrior','infantry',100,[6,4,2,5],10,['molotov','rage','pierce'],[4,3,3],['Molotov Cocktail','Rage','Armour-Piercing Bullets']],
 [11,'Amphibious APC','amphibious',180,[7,3,4,6],12,['swim','transport','suppress'],[0,0,3],['Amphibious','Troop Transport','Suppressive Fire']]
]

const heroes={...greekHeroes,...steppeHeroes,...malagasyHeroes,
 Kaleo:{cost:200,move:7,range:10,cool:[0,5,0],keys:['hopper','summonShark','taxi']},
 Tavita:{cost:175,move:6,cool:[0,5,5],keys:['hopper','summonEagle','bunker']},
 Birendra:{cost:175,move:5,cool:[0,0,3]},
 Arjun:{cost:200,move:7,hp:7,atk:5,range:1,melee:2,cool:[0,3,0]},
 Boris:{cost:200,move:6,cool:[3,0,3]},Maxim:{cost:175,cool:[3,4,3]},
 Tom:{cost:175,hp:5,cool:[3,3,2]},Jack:{cost:200,hp:7,cool:[4,4,1]},
 Manaia:{cost:150,cool:[4,4,4]},Jackson:{cost:175,hp:7,range:1,cool:[3,5,3]}
}
const heroSkills={...greekSkills,...malagasySkills,
 [warlord]:['Summon Ghost Rider','Engine Lance','Burning Fear'],
 [hunter]:['Garden of Eden',"Gaia's Nephew",'Like a Mole'],
 Kaleo:['Island Hopper','Shark Summon','Shark Swimmer'],
 Tavita:['Island Hopper','Eyes of the Eagle','Bunker Deployment'],
 Birendra:['I Am Groot','Toughen Up','Fire Squad'],
 Arjun:['I Am Groot','Kukris Tornado','One With the Earth'],
 Boris:['Minigun Barrage','Timber Clearance','Russian Nuke'],
 Maxim:['Sandbag Deployment','Let Them Bleed','Last Stand'],
 Manaia:['Māori Rage','Kiwi Endurance','Enemy Eyes'],
 Jackson:['Silent Hunter','Cloaking Aura','Anti-Personnel Mine'],
 Tom:['Ghost Operative','Vehicle Sabotage','Precision Sniper'],
 Jack:['Airstrike','Recon Drone','Medic Transfer']
}
export const skillsFor=(name,i)=>heroSkills[name]||defs[i].skills
// Wildlife, companions and the free Assault Carrier are never bought and never keep an army alive.
const recruit=(i,kind)=>!summoned({i})&&i!==LEMUR&&kind!=='beast'&&kind!=='myth'&&i!==CARRIER
export const defs=[]
for(const [i,name,kind,cost,stats,range,keys,cool,skills] of rows){
 defs[i]={i,name,kind,cost,stats,range,keys,cool,skills,shoot:i===9?2:1,melee:i===YETI?3:i===10?2:1,
   temporary:summoned({i})||i===LEMUR,persistent:recruit(i,kind),refundable:recruit(i,kind),
   factions:!recruit(i,kind)?[]:Object.keys(factions).filter(f=>![HOP,RIDER,GURKHA,RAIDER,TOA,OIL_RAIDER,9,10].includes(i)||factions[f].specialist===i)}
}
export const types=defs.map(d=>d.name),stats=defs.map(d=>d.stats)
export const regular=u=>defs[u.i].kind==='infantry',hero=u=>defs[u.i].kind==='hero'
export const foot=u=>regular(u)||hero(u),amphibious=u=>defs[u.i].kind==='amphibious'
export const ship=u=>defs[u.i]?.kind==='naval'
export const vehicle=u=>amphibious(u)||ship(u)||defs[u.i].kind==='vehicle'
export const meleeDice=u=>heroes[u.name]?.melee??defs[u.i].melee
export const canCapture=(u,mode)=>armyUnit(u)&&!u.frenzy&&!u.buried&&!u.carrier&&u.hp>0&&(mode==='domination'?u.i!==8:foot(u)||mode==='ctf'&&u.i===7)
export const available=(i,f)=>defs[i]?.factions.includes(f)
export const unitCost=(i,f)=>heroes[names[f]?.[i-4]]?.cost??defs[i].cost
// Fights hand to hand only. A bunker or the shooting stance never gives reach.
export const brawler=u=>u.name==='Jackson'||u.name==='Arjun'||u.i===TOA
export const weaponRange=u=>u.name==='Leonidas'&&u.hp?lastStand(u).range:heroes[u.name]?.range??defs[u.i].range
export const skillKey=(u,a)=>hero(u)?(heroes[u.name]?.keys||heroSkills[u.name])?.[a]:defs[u.i].keys[a]
export const cooldown=(u,a)=>(heroes[u.name]||defs[u.i]).cool[a]
export function unitStats(i,name){
 const [move,atk,def,hp]=stats[i]
 return [heroes[name]?.move??move,heroes[name]?.atk??atk,heroes[name]?.def??def,heroes[name]?.hp??hp]
}
export const canSwim=u=>hopper(u)||u.i===SHARK||swims(u.i)||u.i===CHAMELEON||amphibious(u)||ship(u)||u.i===3||u.name==='Manaia'
export const stepCost=(u,t)=>flying(u)||u.i===CHAMELEON||isCarrier(u)&&t.water||ship(u)||u.i===SHARK||swims(u.i)&&t.water||u.i===ANACONDA&&t.tree||climbs(u)||(highlander(u)||isLemur(u))&&t.tree?1:t.water||((t.rock||t.tree&&(t.jungle||u.i===6))&&u.name!=='Manaia')?2:1
// Unique units: heroes, and the naval units with their own limit.
export const most=i=>hero({i})?1:limited(i)
// New Zealand no longer recruits Gunslingers. Battles that started with them play on.
export const retired=(i,f)=>i===9&&f==='New Zealand'
export function validRoster(p,f,limit,running=false){
 if(!Object.hasOwn(names,f)||!Array.isArray(p)||![8,12,14,15,18,23,24,26,27,29,33,defs.length].includes(p.length))return false
 let count=0,total=0
 for(const [i,n] of p.entries()){
  if(!Number.isInteger(n)||n<0||n&&(!available(i,f)&&!(running&&retired(i,f))||n>most(i)))return false
  total+=n*unitCost(i,f)
  count+=n
 }
 return total<=limit&&count>0&&count<=20
}
export const briefs={
 [OIL_RAIDER]:malagasyBriefs[OIL_RAIDER],
 [TOA]:toaBriefs,[CHAMELEON]:infernoBriefs,[CARRIER]:carrierBriefs,
 9:['Twin pistols • 2 shots at one target, 1 HP per wound. One melee die.',
 'Choose two different enemies in range and confirm one shot at each. 2 rounds.',
 'Deal 2 HP to visible enemy infantry or a hero. At range 2, choose a shared open hex and stay there. Entry hazards apply before the stab. No MP cost.',
 'Survive lethal damage at 1 HP once per battle.'],
 10:['AK-47 • 1 shot. Pickaxe • 2 melee dice.',
 'Ignite one hex within 4 for 3 rounds. Burns trees, houses and spare bridges. All troops on foot lose 1 HP on entry and each round. 4 rounds.',
 'Three pickaxe strikes against an adjacent enemy, up to 3 HP. 3 rounds.',
 'Shoot a visible ground vehicle for 3 HP on success. 3 rounds.'],
 11:['Six-wheel armoured transport • roof machine gun.',
 'Cross or stop in water for 2 movement points per hex.',
 'Carry three regular infantry. Board or exit to adjacent land for 1 point each. Evacuation costs 1 HP, with no survivors if trapped.',
 'Rotate a line of three hexes within 12. One independent attack per occupant for 1 HP, including allies. 3 rounds.']
}

export const capacity=3
export const seats=a=>isCarrier(a)?CARRIER_CAPACITY:capacity
export function legalTarget(key,v){
 switch(key){
  case 'knife':return foot(v)
  case 'rage':return foot(v)||vehicle(v)
  case 'pierce':return vehicle(v)
  case 'split':return true
  default:return false
 }
}
