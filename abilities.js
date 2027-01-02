import {greekBriefs,portraits} from './greece.js'
import {skillsFor,cooldown,skillKey,islandBriefs,mountainSkills,briefs} from './definitions.js'
import {steppeBriefs} from './steppe.js'
import {wild,wildBriefs,wildIcons,strikes} from './wildlife.js'
import {inferno} from './chameleon.js'
import {toa,toaIcons} from './toa.js'
import {malagasy,malagasyBriefs,malagasyIcons,LEMUR} from './malagasy.js'
import {isLeviathan,navalBriefs,naval} from './naval.js'
const shotgunAim=2,shotgunSide=3
const roles={Assault:'Frontline infantry for close-range attacks and defensive positions.',Medic:'Keeps infantry alive and disrupts enemy movement.',Engineer:'Anti-vehicle specialist who repairs vehicles and places obstacles.',Recon:'Long-range scout who detects traps and crosses water.',Tank:'Armoured firepower and battlefield detection. Reinforced Armour grants 1 temporary HP through this round. Standard successful shots deal 2 HP.',Motorcycle:'Mobile raider that can cross rocky terrain.',Boris:'Heavy assault hero with devastating area attacks.',Maxim:'Defensive commander who protects and strengthens nearby allies.',Tom:'Stealth commando specialising in vehicle sabotage and precision attacks.',Jack:'Support commander with seven HP, aerial attacks and reconnaissance.',Manaia:'Mobile support and intelligence hero.',Jackson:'Invisible melee specialist with a mere pounamu and seven HP.'}
const descriptions={Manaia:['Adjacent allies gain +1 attack and temporary HP for two rounds.','Crosses trees and rocks; swims at half speed.','Tracks a visible enemy and reveals hidden enemies and traps within six hexes for two rounds.'],Jackson:['Invisible until melee; guaranteed 1–2 HP damage and retaliation, then four-hex retreat.','Conceals and escorts up to two adjacent allies for two rounds.','Hidden single-use mine deals 2 HP to infantry or heroes; recon detects within four hexes.'],Assault:['On 3+, deals 2 HP to target hex and 1 HP to surrounding hexes.','Deploy permanent cover on the shared edge. Troops pay +1 MP to cross. Vehicles crush the edge.',`Aim at an adjacent hex. Hit on ${shotgunAim}+ there and ${shotgunSide}+ on each side. Each hit deals 1 HP. Allies can be hit.`],Medic:['Places a temporary healing station.','Creates smoke that hinders enemy shooting.','Places a hidden damaging trap that immobilises infantry.'],Engineer:['On 3+, deals 3 HP to tanks, motorcycles and APCs or 2 HP to other units.','Places an obstacle that blocks vehicles.','Places a station that boosts nearby friendly shooting damage.'],Recon:['Improves accuracy on the next round.','Conceals the scout at longer distances.','Passively allows water traversal.'],Tank:['Fires at two opposing hexes around a target.','Temporarily increases defence and HP capacity.','Reveals concealed enemies and traps within 10 hexes.'],Motorcycle:['Crosses rocks at increased movement cost but cannot stop on them.','Shoots and then moves using remaining movement points.','Fires a rocket at one hex for up to 2 HP damage.'],Boris:['Attacks three connected hexes with independent rolls.','Permanently removes an adjacent tree.','Once per battle, irradiates five hexes within 18 hexes for three rounds.'],Maxim:['Deploys five connected wall edges. Crossing costs troops +1 MP. Vehicles flatten crossed bags.','Gives adjacent allies +1 Attack and Defence for two rounds.','Sacrifices Maxim to restore an adjacent destroyed friendly tank to full 8 HP. Tank activates next round.'],Tom:['Cannot be directly targeted by enemy vehicles; area damage still applies.','Deals 2 HP to an adjacent vehicle and immobilises it next round.','Guaranteed 1 HP damage to infantry or heroes within 18 hexes, subject to rock obstruction.'],Jack:['Deals 2 HP to a hex within 18 hexes and permanently blocks ground movement there.','Deploys a 2 HP flying scout that detects hidden units and traps within six hexes. Diving Detonation strikes one hex within 3 for 2 HP against troops or 1 HP against vehicles. Crossing an enemy eagle destroys both aircraft without a blast.','Transfers 1 personal HP to an adjacent injured friendly infantry unit or hero.']}
Object.assign(descriptions,{
 'Recon Drone':['Dive up to 3 hexes. Detonate on one hex for 2 HP against an enemy on foot or 1 HP against a vehicle. The drone is lost. During movement a collision with a hostile eagle destroys both without a blast.'],
 'Sea Eagle':['Scout hidden units and traps within 5. Ranged hits require a natural 6. Dive on an enemy on foot within 3 for 2 HP, then depart. A collision with an enemy drone destroys both.']
})
descriptions.Tank[0]='Rotate two connected hexes within 16. Each clear shot hits on 4+ for 2 HP, including friendly fire.'
descriptions.Medic=['Build adjacent. Heals adjacent friendly troops on foot by 1 HP after their combat phase for 3 rounds.','Place a rotating line of three smoke hexes within 4 for two rounds. Obscures fire.','Trap an adjacent empty hex. Enemy infantry lose 1 HP and are immobilized through their next movement.']
descriptions.Recon[1]='Hide for up to 3 rounds with movement reduced to 3. Firing or entering water breaks the cloak.'
descriptions.Engineer[2]='Deploy next to the engineer for 3 rounds. Adjacent friendly shooters gain +1 damage.'
const categories={
 Offensive:['✹','#983e36'],Defensive:['⬟','#24588d'],Support:['✚','#216344'],Movement:['➜','#785613'],Summoning:['✦','#6c438f'],Passive:['◇','#49525b']
}
const groups={
 Passive:['revenge','lastSpartan','stoneCold','divine','baptism','evade','reflexes','chameleon','aps','wind','indirect','spectral','scout','snakeHide',11,21,'Silent Hunter','Kiwi Endurance','Ghost Operative','duck','swim','tree','climb','disguise','I Am Groot','Toughen Up','One With the Earth','hopper','pack','tinder','jungleghost'],
 Summoning:['callwild','party','spirit','garden','Recon Drone','summonShark','summonEagle'],
 Movement:['enraged','feeding','mole','taxi','transport',22],
 Defensive:['wallGuard','grow','roots','challenge',1,4,7,10,19,'Sandbag Deployment','Cloaking Aura','bunker'],
 Support:['rally','fury','gaia',3,8,9,20,'Last Stand','Fire Squad','Let Them Bleed','Timber Clearance','Medic Transfer','Māori Rage','Enemy Eyes']
}
const {yeti,wolf,worm,gaggle,bear,moa,shark}=wild
const ranges={rockon:yeti.rock.range,finalroar:yeti.roar.radius,deathroll:1,tailslap:1,callwild:wolf.call.range,thehunt:wolf.hunt.range,dinner:worm.dinner.dash+1,spitter:worm.spit.range,
 honk:gaggle.honk.radius,goose:gaggle.goose.range,poop:gaggle.poop.range,pursuit:1,stunroar:bear.roar.radius,wrath:1,squeeze:1,coil:1,kick:1,stampede:moa.rush.length,feed:1,swarm:shark.bomb.range,
 extract:1,firebomb:malagasy.raider.molotov.range,bind:malagasy.guardian.bind.range,frenzy:malagasy.queen.frenzy.range,party:1,
 challenge:toa.challenge.radius,execute:1,hook:toa.hook.range,firespit:inferno.spit.range,tongue:inferno.tongue.range,freeze:naval.freeze.range,barrage:naval.barrage.range,pull:naval.pull.range,triple:8,spirit:3,lance:5,fear:1,garden:3,gaia:5,possess:1,venom:2,0:4,1:1,2:1,3:1,4:4,5:1,6:10,7:1,8:1,18:16,20:10,22:8,23:10,
 'Minigun Barrage':12,'Timber Clearance':1,'Russian Nuke':18,'Sandbag Deployment':1,'Last Stand':1,'Vehicle Sabotage':1,'Precision Sniper':18,'Airstrike':18,'Recon Drone':1,'Medic Transfer':1,'Anti-Personnel Mine':1,'Fire Squad':6,'Kukris Tornado':1,
 split:5,knife:2,molotov:4,rage:1,pierce:10,suppress:12,drown:1,sabotage:1,bite:1,swoop:3,detonate:3,summonEagle:3,summonShark:3,bunker:1}
// Abilities with their own symbol instead of the category's
const emblems={challenge:'⛨',execute:'☠✚',hook:'🪝'}
export function info(u,a){
 if(a===-2)return {name:'Fire underground',key:'shell',category:'Offensive',icon:'✹',color:'#983e36',description:'Spend a standard tank attack on a suspected tunnel within 16. Clear line of fire, impact on 4+. A buried target loses 1 HP on its separate 4+ roll. Use regular fire for surface targets.',area:true,confirm:'Fire',action:'Select Area'}
 if(a===-1&&strikes[u.i])return {name:strikes[u.i],key:'strike',category:'Offensive',icon:'✹',color:'#983e36',description:wildBriefs[u.i][0],confirm:'Attack',action:'Select Target'}
 if(a===-1)return {name:'TNT Arrow',key:'tnt',category:'Offensive',icon:'✹',color:'#983e36',description:'Standard attack · Any hex within 8 and all six neighbours. Independent 4+ for 1 HP per ground unit or structure. Friendly fire. Ignores obstacles. One combat action, no cooldown.',area:true,confirm:'Fire',action:'Select Area'}
 const name=skillsFor(u.name,u.i)[a], key=skillKey(u,a)
 const category=Object.keys(groups).find(c=>groups[c].includes(key))||'Offensive'
 const [symbol,color]=categories[category],icon=emblems[key]||symbol,passive=category==='Passive'
 const list=greekBriefs[u.name]||wildBriefs[u.i]||malagasyBriefs[u.name]||malagasyBriefs[u.i]||steppeBriefs[u.name]||islandBriefs[u.name]||mountainSkills[u.name]||(isLeviathan(u)?navalBriefs:briefs[u.i])
 const text=list?.[a+1]||descriptions[u.name]?.[a]
 const self=['wallGuard','fury','rally','athens','finalroar','enraged','feeding','honk','stunroar','grow','challenge',9,10,19,20,'Let Them Bleed','Cloaking Aura','Māori Rage'].includes(key)
 const rotate=['spitter','poop','stampede','extract','firebomb','freeze',4,18,'Sandbag Deployment','suppress','bunker'].includes(key)
 const construct=[1,3,5,7,8,'Sandbag Deployment','Anti-Personnel Mine','bunker'].includes(key)
 const area=['spears','athens','curse','spitter','poop','extract','firebomb','roots','freeze',0,2,4,18,'detonate','suppress','Kukris Tornado','Minigun Barrage','Russian Nuke','Airstrike','molotov'].includes(key)
 const partner=['transport','taxi'].includes(key)
 const action=key==='sprint'?'Choose sprint hex':key==='extract'?'Select barrel':key==='grow'?'Grow a baobab':key==='stampede'?'Select direction':key==='mole'?(u.buried?'Select exit':'Dig'):self?'Activate':partner?'Select Partner':construct||category==='Summoning'?'Select Location':area?'Select Area':'Select Target'
 const cost=u.i===LEMUR&&!passive?'1 combat action · up to '+malagasy.lemur.dash+' more hexes first':key==='grow'?'1 combat action to grow a tree · hiding is passive':key==='mole'?'No combat action · movement or combat':passive?'Passive':partner?'Movement phase · no combat action':key==='Fire Squad'?'Separate command action':'1 combat action'
 const confirm=key==='extract'?'Burn':key==='rockon'?'Throw':key==='thehunt'?'Hunt':key==='stampede'?'Charge':key==='firebomb'?'Throw':key==='roots'?'Raise roots':construct?'Build':category==='Summoning'?'Summon':'Confirm'
 const cd=cooldown(u,a)
 const description=[text,ranges[key]?'Range '+ranges[key]+' hexes':'',cost,cd&&!passive?'Cooldown '+cd+' rounds':''].filter(Boolean).join(' · ')
 return {name,key,description,icon,art:wildIcons[key]||toaIcons[key]||malagasyIcons[key],color,category,passive,self,partner,action,confirm,rotate,area}
}
export const emblem=art=>art?'<i class="emblem" style="display:inline-block;width:1.5em;height:1.5em;vertical-align:-.4em;margin-right:.35em">'+art+'</i>':''
export function armyDescription(n,i){
 const intro=(greekBriefs[n]||wildBriefs[i]||malagasyBriefs[n]||malagasyBriefs[i]||steppeBriefs[n]||islandBriefs[n]||mountainSkills[n]||(isLeviathan({i})?navalBriefs:briefs[i]))?.[0]||roles[n]||''
 return intro+skillsFor(n,i).map((skill,a)=>'<span style="display:block;margin:6px 0;font-size:.88em">'+emblem(info({i,name:n},a).art)+'<strong>'+skill+'</strong> — '+info({i,name:n},a).description+'</span>').join('')
}
export function inspectAbility(u,a,restriction,run){
 const data=info(u,a),d=document.getElementById('abilityCard')
 d.replaceChildren()
 function item(tag,text){const el=document.createElement(tag);el.textContent=text;d.append(el);return el}
 const title=item('h2',data.icon+' '+data.name)
 title.style.background=data.color
 if(portraits[u.name]){const p=item('img','');p.src=portraits[u.name];p.style.cssText='width:100%;height:13vh;object-fit:cover;object-position:center 32%'}
 if(data.art)title.innerHTML=emblem(data.art)+data.name
 item('strong',u.name+' · '+data.category+(data.passive?'':' · Active'))
 item('div',data.description).className='summary'
 if(!data.passive&&restriction)item('p',restriction)
 if(!data.passive&&run){
  const button=item('button',data.action)
  button.disabled=!!restriction
  button.onclick=()=>{d.close();run()}
 }
 item('button',!run||restriction||data.passive?'Back':'Cancel').onclick=()=>d.close()
 if(!d.open)d.showModal()
}
