// The numeric slot is part of the original network protocol. Never renumber it.
// slot, identity, class, cost, move/attack/defence/HP, range, ability IDs, recharge, display names
export const GURKHA=12,YETI=13,NEUTRAL=2
export const flags={Russia:'🇷🇺',USA:'🇺🇸','New Zealand':'🇳🇿',Nepal:'🇳🇵'}
export const highlander=u=>u.i===GURKHA||u.name==='Birendra'||u.name==='Arjun'
export const climbs=u=>u.i===GURKHA||u.i===YETI
export const directTarget=(u,v)=>!(vehicle(u)&&['Tom','Arjun'].includes(v.name))&&(u.name!=='Arjun'||foot(v))
export const mountainSkills={
 Birendra:['Mountain Commander · Rifle and kukri.','Occupy trees to hide until adjacent enemies spot you. Tanks crush tree occupants.','Adjacent infantry and heroes gain 1 temporary HP. Leaving removes the bonus.','Restore the action of a friendly troop on foot within 6 after it acts. Independent of shooting. 3 rounds.'],
 Arjun:['Himalayan Blade · Two melee dice. Infantry and heroes only.','Hide in trees until an enemy approaches. Tanks crush tree occupants.','Spin against adjacent enemy infantry and heroes, including concealed troops. Each D6 deals 1 on 3–5 or 2 on 6. 3 rounds.','Vehicles cannot directly target Arjun. Area damage and hazards still apply.'],
 Gurkha:['Mountain infantry · Assault rifle and kukri.','Occupy trees to hide until an enemy is adjacent. Tanks crush tree occupants.','Enter and stop on rocks for 1 movement point.','Enemies see a moving, targetable rock until adjacent or you attack. Restores next round.']
}
const rows=[
 [GURKHA,'Gurkha','infantry',95,[7,4,3,4],10,['tree','climb','disguise'],[0,0,0],['I Am Groot','Mountain Born','Solid as a Rock']],
 [YETI,'Yeti','beast',0,[5,5,4,10],1,['detect','slam','beast'],[0,3,0],['Primal Instinct','Ground Slam','Mountain Beast']],
 [0,'Assault','infantry',60,[6,3,2,3],12,[0,1,2],[3,3,2],['Grenade Throw','Sandbag Barricade','Shotgun Spree']],
 [1,'Medic','infantry',65,[6,2,2,3],8,[3,4,5],[4,3,3],['Field Hospital','Smoke Grenade','Bear Trap']],
 [2,'Engineer','infantry',85,[5,3,2,3],8,[6,7,8],[2,3,4],['Bazooka','Vehicle Barricade','Ammo Station']],
 [3,'Recon','infantry',80,[7,2,2,3],18,[9,10,11],[3,7,0],['Laser Pointer','Ghillie Suit','Swimming']],
 [4,'Hero 1','hero',150,[3,4,3,6],12,[],[],[]],
 [5,'Hero 2','hero',175,[4,4,3,6],12,[],[],[]],
 [6,'Tank','vehicle',260,[4,5,5,8],16,[18,19,20],[3,3,4],['Dual Shell Strike','Reinforced Armour','Personnel Scan']],
 [7,'Motorcycle','vehicle',90,[6,2,2,4],8,[21,22,23],[0,3,3],['Off-Road Traversal','Drive-by Attack','Motor Rocket']],
 [8,'Recon Drone','drone',0,[10,0,2,2],1,['detonate'],[0],['Self-Destruct']],
 [9,'Gunslinger','infantry',85,[7,3,2,3],5,['split','knife','duck'],[2,3,0],['Split Shot',"That's Not a Knife",'Duck and Cover']],
 [10,'Gulag Warrior','infantry',100,[6,4,2,5],10,['molotov','rage','pierce'],[4,3,3],['Molotov Cocktail','Rage','Armour-Piercing Bullets']],
 [11,'Amphibious APC','amphibious',180,[7,3,4,6],12,['swim','transport','suppress'],[0,0,3],['Amphibious','Troop Transport','Suppressive Fire']]
]
export const names={Nepal:['Birendra','Arjun'],Russia:['Boris','Maxim'],USA:['Tom','Jack'],'New Zealand':['Manaia','Jackson']}
const heroes={
 Birendra:{cost:175,move:5,cool:[0,0,3]},
 Arjun:{cost:200,move:7,hp:7,atk:5,range:1,melee:2,cool:[0,3,0]},
 Boris:{cost:200,move:6,cool:[3,0,3]},Maxim:{cost:175,cool:[3,4,3]},
 Tom:{cost:175,hp:5,cool:[3,3,2]},Jack:{cost:200,hp:7,cool:[4,4,1]},
 Manaia:{cost:150,cool:[4,4,4]},Jackson:{cost:175,hp:7,range:1,cool:[3,5,3]}
}
const heroSkills={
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
export const defs=[]
for(const [i,name,kind,cost,stats,range,keys,cool,skills] of rows){
 defs[i]={i,name,kind,cost,stats,range,keys,cool,skills,shoot:i===9?2:1,melee:i===YETI?3:i===10?2:1,
   factions:i===GURKHA?['Nepal']:i===YETI?[]:i===10?['Russia']:i===9?['USA','New Zealand']:i===8?[]:Object.keys(names)}
}
export const types=defs.map(d=>d.name),stats=defs.map(d=>d.stats)
export const regular=u=>defs[u.i].kind==='infantry',hero=u=>defs[u.i].kind==='hero'
export const foot=u=>regular(u)||hero(u),amphibious=u=>defs[u.i].kind==='amphibious'
export const vehicle=u=>amphibious(u)||defs[u.i].kind==='vehicle'
export const meleeDice=u=>heroes[u.name]?.melee??defs[u.i].melee
export const canCapture=(u,mode)=>u.s!==NEUTRAL&&!u.carrier&&u.hp>0&&(mode==='domination'?u.i!==8:foot(u)||mode==='ctf'&&u.i===7)
export const available=(i,f)=>defs[i]?.factions.includes(f)
export const unitCost=(i,f)=>heroes[names[f]?.[i-4]]?.cost??defs[i].cost
export const weaponRange=u=>heroes[u.name]?.range??defs[u.i].range
export const skillKey=(u,a)=>hero(u)?heroSkills[u.name]?.[a]:defs[u.i].keys[a]
export const cooldown=(u,a)=>(heroes[u.name]||defs[u.i]).cool[a]
export function unitStats(i,name){
 const [move,atk,def,hp]=stats[i]
 return [heroes[name]?.move??move,heroes[name]?.atk??atk,def,heroes[name]?.hp??hp]
}
export const canSwim=u=>amphibious(u)||u.i===3||u.name==='Manaia'
export const stepCost=(u,t)=>u.i===8||climbs(u)||highlander(u)&&t.tree?1:t.water||((t.rock||t.tree&&(t.jungle||u.i===6))&&u.name!=='Manaia')?2:1
export function validRoster(p,f,limit){
 if(!Object.hasOwn(names,f)||!Array.isArray(p)||![8,12,defs.length].includes(p.length))return false
 let count=0,total=0
 for(const [i,n] of p.entries()){
  if(!Number.isInteger(n)||n<0||n&&(!available(i,f)||hero({i})&&n>1))return false
  total+=n*unitCost(i,f)
  count+=n
 }
 return total<=limit&&count>0&&count<=20
}
export const briefs={
 9:['Twin pistols • 2 shots at one target, 1 HP per wound. One melee die.',
 'Choose two different enemies in range and confirm one shot at each. 2 rounds.',
 'Adjacent enemy infantry or hero takes 2 HP without a roll. 3 rounds.',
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
export function legalTarget(key,v){
 switch(key){
  case 'knife':return foot(v)
  case 'rage':return foot(v)||vehicle(v)
  case 'pierce':return vehicle(v)
  case 'split':return true
  default:return false
 }
}
