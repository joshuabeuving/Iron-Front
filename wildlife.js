// Native wildlife. One registry decides what lives on which battlefield, one match setting
// decides whether it is there, and every balance value of the animals is here.
// Network slots are append-only. Existing ones keep their number.
export const YETI=13,SHARK=15,CROC=17,WOLF=21,WORM=22,GAGGLE=29,BEAR=30,ANACONDA=31,MOA=32
import {MEDUSA} from './greece.js'
const CHAMELEON=24

// Initial balancing defaults where the design left a number open are marked with *.
export const wild={
 yeti:{hp:10,move:5,sight:5,maul:{swings:3,damage:2},
  rock:{range:7,damage:3,reach:1,cooldown:3},
  roar:{radius:5,distance:6,cooldown:5},
  rage:{move:2,rounds:2,cooldown:4}},
 croc:{hp:6,move:6,sight:3,bite:2,
  roll:{foot:3,vehicle:1,cooldown:3},
  tail:{rounds:1,cooldown:3},
  frenzy:{move:3,rounds:1,cooldown:3}},
 wolf:{hp:3,move:9,sight:10,bite:1,
  pack:{range:3,count:3},
  call:{range:3,cooldown:5},
  hunt:{range:10,run:12,cooldown:4}},            // run: longest path one wolf may take *
 worm:{hp:12,move:5,sight:6,bite:3,               // sight *
  dinner:{dash:5,success:5,cooldown:3},
  spit:{range:6,damage:1,cooldown:2},
  fire:2},
 gaggle:{hp:5,land:6,water:7,sight:8,peck:1,      // sight *
  honk:{radius:3,cooldown:4},
  goose:{range:10,foot:2,vehicle:1,cooldown:3},
  poop:{range:3,cost:3,rounds:3,cooldown:4}},
 bear:{hp:10,land:7,water:5,sight:8,swipe:2,
  maul:{living:3,vehicle:1},
  roar:{radius:5,cooldown:4},
  wrath:{damage:3,cooldown:3}},
 snake:{hp:10,land:5,water:7,sight:6,bite:2,      // sight *
  squeeze:{damage:2,cooldown:3},
  ghost:{sight:2},
  coil:{damage:3,rounds:1,cooldown:4}},
 moa:{hp:10,move:9,sight:9,peck:2,                // sight *
  kick:{damage:3,push:3,cooldown:3},
  rush:{length:7,damage:1,cooldown:4},
  feed:{hp:2,cooldown:3}},
 shark:{hp:5,move:9,bite:3,bomb:{range:5,damage:3}}
}
const {yeti,croc,wolf,worm,gaggle,bear,snake,moa,shark}=wild

// Attack and defence only matter for dice attacks. New animals follow the older ones *.
export const wildRows=[
 [YETI,'Yeti','beast',0,[yeti.move,5,4,yeti.hp],1,['rockon','finalroar','enraged'],[yeti.rock.cooldown,yeti.roar.cooldown,yeti.rage.cooldown],['Rock On!','The Final Roar','Enraged']],
 [CROC,'Saltwater Crocodile','beast',0,[croc.move,3,3,croc.hp],1,['deathroll','tailslap','feeding'],[croc.roll.cooldown,croc.tail.cooldown,croc.frenzy.cooldown],['Death Roll','Tail Slap','Feeding Frenzy']],
 [WOLF,'Steppe Wolf','beast',0,[wolf.move,3,2,wolf.hp],1,['pack','callwild','thehunt'],[0,wolf.call.cooldown,wolf.hunt.cooldown],['Pack Mentality','Call of the Wild','The Hunt Is On']],
 [WORM,'Mongolian Death Worm','beast',0,[worm.move,5,4,worm.hp],1,['dinner','spitter','tinder'],[worm.dinner.cooldown,worm.spit.cooldown,0],['It’s Dinner!','Poison Spitter','Vulnerability to Fire']],
 [GAGGLE,'Angry Gaggle','beast',0,[gaggle.water,2,2,gaggle.hp],1,['honk','goose','poop'],[gaggle.honk.cooldown,gaggle.goose.cooldown,gaggle.poop.cooldown],['Honk of Doom','Duck, Duck, GOOSE!','Green Poop']],
 [BEAR,'Polar Bear','beast',0,[bear.land,5,4,bear.hp],1,['pursuit','stunroar','wrath'],[0,bear.roar.cooldown,bear.wrath.cooldown],['Maul','Stunning Roar','The Wrath of Bear']],
 [ANACONDA,'Giant Anaconda','beast',0,[snake.water,4,3,snake.hp],1,['squeeze','jungleghost','coil'],[snake.squeeze.cooldown,0,snake.coil.cooldown],['Squeeze of Death','Jungle Ghost','Crushing Coil']],
 [MOA,'Giant Moa','beast',0,[moa.move,4,3,moa.hp],1,['kick','stampede','feed'],[moa.kick.cooldown,moa.rush.cooldown,moa.feed.cooldown],['Mighty Kick','Stampede','Chicken Feed']],
 [SHARK,'Reef Shark','companion',0,[shark.move,3,3,shark.hp],1,['bite','swarm'],[0,0],['Shark Bite','Swarming Bomb']]
]
// Every animal keeps a plain attack beside its three abilities.
export const strikes={[YETI]:'Maul',[CROC]:'Bite',[WOLF]:'Bite',[WORM]:'Eruption',[GAGGLE]:'Peck',[BEAR]:'Swipe',[ANACONDA]:'Bite',[MOA]:'Peck'}
export const strikeDamage={[CROC]:croc.bite,[WOLF]:wolf.bite,[WORM]:worm.bite,[GAGGLE]:gaggle.peck,[BEAR]:bear.swipe,[ANACONDA]:snake.bite,[MOA]:moa.peck}

export const wildBriefs={
 [YETI]:[`Neutral giant of the Himalayas. Climbs rock and forest, cannot enter open water. Maul: ${yeti.maul.swings} claw swings at an adjacent target, ${yeti.maul.damage} HP each.`,
  `Lift a real rock from the Yeti’s own or an adjacent hex and throw it at infantry, a hero or a vehicle. Normal shooting dice, ${yeti.rock.damage} HP on a hit. The rock and its cover are gone for good.`,
  `Every enemy on the ground within ${yeti.roar.radius} flees at once to at least ${yeti.roar.distance} hexes away, or as far as it can. No damage and no movement points. Mines, traps, fire and oil on the way still count.`,
  `Red eyes and long strides: movement ${yeti.move} becomes ${yeti.move+yeti.rage.move} for ${yeti.rage.rounds} rounds. No extra attack or health.`],
 [CROC]:[`Neutral hunter of the channels. Swims ${croc.move} hexes, never leaves the water. Solomon Islands natives are safe. Bite: adjacent target in water or on a beach, ${croc.bite} HP.`,
  `Grab an adjacent target in water or on a beach and roll with it. ${croc.roll.foot} HP to infantry and heroes, ${croc.roll.vehicle} HP to vehicles. The victim keeps its place.`,
  `Hit an adjacent ship or amphibious vehicle in the water with the tail. No damage. It cannot move, attack or use abilities through the next round.`,
  `Swim ${croc.move+croc.frenzy.move} hexes instead of ${croc.move} for ${croc.frenzy.rounds} round. No extra damage.`],
 [WOLF]:[`Steppe pack of up to ${wolf.pack.count}. Bite: adjacent soldier or hero, ${wolf.bite} HP.`,
  `+1 maximum HP for every other living pack member within ${wolf.pack.range} hexes. Lost again when they separate. Wounds stay.`,
  `Howl a new wolf onto a free hex within ${wolf.call.range}. At most ${wolf.pack.count} wolves live at once. The whole pack shares this cooldown.`,
  `All three wolves alive and an enemy soldier or hero within ${wolf.hunt.range} of each: they run to three different hexes next to it and bite once each. The whole pack shares this cooldown.`],
 [WORM]:[`Mythical wildlife. Tunnels ${worm.move} hexes under any land and always surfaces where it stops. Eruption: adjacent ground target, ${worm.bite} HP.`,
  `Tunnel up to ${worm.dinner.dash} more hexes next to infantry, a hero or a land vehicle and roll one D6. On ${worm.dinner.success}+ it swallows the target whole. Otherwise no damage. The worm stays where it surfaced.`,
  `Spit venom over a triangle of three connected hexes in any of six directions. ${worm.spit.damage} HP to every unit in it, friends included. No lasting pool.`,
  `Every fire attack and burning hex hurts the worm twice as much. Once per event.`],
 [GAGGLE]:[`Five geese that act as one unit. Every HP is one goose. Walks ${gaggle.land}, swims ${gaggle.water}. Peck: adjacent target, ${gaggle.peck} HP.`,
  `All enemy infantry, heroes and vehicles within ${gaggle.honk.radius} lose standard attacks and offensive abilities in their next combat phase. They can still move. No damage.`,
  `Take off, fly up to ${gaggle.goose.range} hexes over anything and land next to the target. ${gaggle.goose.foot} HP to infantry and heroes, ${gaggle.goose.vehicle} HP to vehicles.`,
  `Foul a triangle of three connected land hexes. Each costs infantry, heroes and land vehicles ${gaggle.poop.cost} movement in total for ${gaggle.poop.rounds} rounds. No damage, no stacking. Geese do not care.`],
 [BEAR]:[`The Arctic’s relentless hunter. Walks ${bear.land}, swims ${bear.water}. Swipe: adjacent target, ${bear.swipe} HP.`,
  `Locks on to the first animal or military unit within ${bear.sight} hexes, whatever its side, and hunts it until it is dead. Adjacent: ${bear.maul.living} HP to infantry, heroes and animals, ${bear.maul.vehicle} HP to vehicles. No cooldown.`,
  `Everyone else on the ground within ${bear.roar.radius}, animals too, cannot move in its next movement phase. Attacks and abilities without movement still work.`,
  `Crush an adjacent vehicle for ${bear.wrath.damage} HP.`],
 [ANACONDA]:[`Ambush hunter of the Amazon. Crawls ${snake.land}, swims ${snake.water} and slips through trees. Bite: adjacent target, ${snake.bite} HP.`,
  `Coil around an adjacent soldier or hero. ${snake.squeeze.damage} HP at once and ${snake.squeeze.damage} HP every later round. Neither of the two can move or attack anyone else. Killing the snake frees the victim. Recharges after it lets go.`,
  `Invisible in bushes, trees and water beyond ${snake.ghost.sight} hexes. Attacking reveals it through the next round.`,
  `Wrap an adjacent vehicle. ${snake.coil.damage} HP, and it cannot move, attack or use abilities through the next round.`],
 [MOA]:[`Giant flightless bird of Aotearoa. Runs ${moa.move} hexes. Peck: adjacent target, ${moa.peck} HP.`,
  `Kick an adjacent soldier or hero for ${moa.kick.damage} HP and up to ${moa.kick.push} hexes straight back. Obstacles and occupied hexes stop the flight.`,
  `Charge up to ${moa.rush.length} hexes in a straight line. Every unit in the lane, friends included, loses ${moa.rush.damage} HP once and is knocked aside. Stops at obstacles and at units with nowhere to go.`,
  `Swallow an adjacent regular or specialist soldier with ${moa.feed.hp} HP or less. No roll. Heroes and vehicles are safe.`],
 [SHARK]:['Kaleo’s companion. Hidden in water. Carries a swimmer as a Water Taxi.',
  `Bite an adjacent enemy on foot in water or on a beach, a crocodile or a hull in the water. ${shark.bite} HP, then the shark is gone.`,
  `Charge a ship or amphibious vehicle in the water within ${shark.bomb.range} hexes. ${shark.bomb.damage} HP, and the shark dies with the blast.`]
}

// ------------------------------------------------------------------ registry
// Keys are the ids of the maps. The citadel has no native animals.
// home: starting hexes. With two sets, priority picks one, so neither army is favoured.
export const habitats={
 highlands:{text:'Yeti',natives:[{i:YETI,home:[[[16,11]],[[18,13]]],beat:[[10,12],[24,12]]}]},
 guadalcanal:{text:'Saltwater Crocodiles',natives:[{i:CROC,home:[[[11,19],[23,4]]]}]},
 steppe:{text:'Steppe Wolf pack and Mongolian Death Worm',natives:[
  {i:WOLF,home:[[[16,14],[17,14],[17,15]],[[16,9],[17,9],[17,10]]],beat:[[17,4],[17,20]]},
  {i:WORM,home:[[[17,9]],[[17,14]]],beat:[[17,20],[17,4]]}]},
 greece:{text:'Medusa guards the temple. Divine Will prevents conversion',natives:[{i:MEDUSA,home:[[[17,5]]]}]},
 madagascar:{text:'Inferno Chameleon. The side that defeats it unlocks Invisibility for its infantry',natives:[{i:CHAMELEON,home:[]}]},
 dutch:{text:'Angry Gaggle',natives:[{i:GAGGLE,home:[[[17,9]],[[17,15]]],beat:[[17,6],[21,12],[17,18],[13,12]]}]},
 snow:{text:'Polar Bear',natives:[{i:BEAR,home:[[[17,9]],[[17,15]]],beat:[[17,5],[22,12],[17,19],[14,14]]}]},
 amazon:{text:'Giant Anaconda',natives:[{i:ANACONDA,home:[[[17,9]],[[17,15]]],beat:[[17,3],[17,21]]}]},
 grass:{text:'Giant Moa',natives:[{i:MOA,home:[[[15,9]],[[20,14]]],beat:[[13,12],[17,5],[21,12],[17,19]]}]}
}
export const nativeText=map=>habitats[map]?'Native wildlife: '+habitats[map].text+'.':'No native wildlife on this battlefield.'
export const natives=map=>habitats[map]?.natives||[]
export const beat=(map,i)=>natives(map).find(n=>n.i===i)?.beat
// The animals a new battle starts with, as unit ids.
export const fauna=(map,on)=>on?natives(map).flatMap(n=>n.i===CHAMELEON?[n.i]:n.home[0].map(()=>n.i)):[]

// Battles saved before the single setting had one switch per map and three steppe modes.
export function wildlifeSetting(st){
 if(st.fauna)return st.wildlifeEnabled!==false
 if(st.map==='highlands')return (st.yetiEnabled??st.wildlifeEnabled)!==false
 if(st.map==='steppe'&&st.packMode==='off')return false
 return st.wildlifeEnabled!==false
}
export function savedFauna(st){
 if(st.fauna)return st.fauna
 if(!wildlifeSetting(st))return []
 if(st.map==='steppe'){
  const mode=st.packMode??'natural'
  return [...mode==='mythical'?[]:[WOLF,WOLF,WOLF],...mode==='natural'?[]:[WORM]]
 }
 return ['highlands','guadalcanal','madagascar'].includes(st.map)?fauna(st.map,true):[]
}

export const isBear=u=>u?.i===BEAR,isAnaconda=u=>u?.i===ANACONDA
export const swims=i=>[CROC,GAGGLE,BEAR,ANACONDA].includes(i)
// Hexes one move may cover on land and in water.
export const landReach=i=>({[GAGGLE]:gaggle.land,[ANACONDA]:snake.land})[i]??Infinity
export const waterReach=i=>({[BEAR]:bear.water})[i]??Infinity

// ------------------------------------------------------------------ symbols
const svg=body=>'<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" style="display:block">'+body+'</svg>'
const line=(d,c,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const fill=(d,c,s='#14191b',w=.9)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`
const waves=(x,y,c,s=1)=>[4,7.5,11].map(r=>line(`M${x+r*.7*s} ${y-r*.7}A${r} ${r} 0 0 ${s>0?1:0} ${x+r*.7*s} ${y+r*.7}`,c,1.7)).join('')
const water=y=>line(`M1.500 ${y}q2.600-2.400 5.200 0t5.200 0 5.200 0 5.200 0`,'#7fd4f2',1.8)
const hex=(x,y,c)=>fill(`M${x-3.8} ${y}l1.900-3.300h3.800l1.900 3.300-1.900 3.300h-3.800z`,c,'#1b2314',.8)
const goose=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${fill('M0 6c4 2 9 1 11-3-3 0-4-2-7-2-2 0-2-2-2-5a2.300 2.300 0 0 0-4.500-.5L-5-3l3 .8C-1.500 1-2 4 0 6z','#f7f6ef')}${fill('M-2.400-5.400-6-3.700l3.600.9z','#ff9a1f')}<circle cx="-.5" cy="-5" r=".7" fill="#111"/></g>`
export const wildIcons={
 rockon:svg(fill('M8 9 5.500 5.500 9 2l6-.5 4 3.500-1.500 4.500-4 1.500z','#9aa09a')+line('M7 21l1-6-3-5M17 21l-1-6 3-5M8 15h8','#e9f1f6',2.6)),
 finalroar:svg(fill('M2 7c3-4 8-4 10 0l-3 2 3 3-3 2 2 3c-3 3-8 1-9-3z','#dce7ee')+waves(11,11.5,'#ffd257')),
 enraged:svg(fill('M4 5l5 2.500h6L20 5l-1 10c-1 4-4 6-7 6s-6-2-7-6z','#cfdde6')+fill('M6.500 10.500 11 12.500 7 14zM17.500 10.500 13 12.500 17 14z','#ff2a1c','#5e0a05')+line('M9 17.500l1.500-1 1.500 1 1.500-1 1.500 1','#14191b',1.3)),
 deathroll:svg(fill('M3 12c2-4 6-5 9-4l8-1-6 4 6 3-8 1c-4 2-8 0-9-3z','#5e7a45')+line('M5 4.500c5-4 12-3 15 1.500M20 6l.4-4M20 6l-4-.4M19 19.500c-5 4-12 3-15-1.500M4 18l-.4 4M4 18l4 .4','#ffcf4a',1.8)),
 tailslap:svg(fill('M2 15c5 1 9-1 11-6l2-6 3 1.500-1 5c-2 7-8 9-15 7.500z','#5e7a45')+line('M17 11l3-2M18 14l4 0M16.500 17l3 2.500','#fff',1.7)+water(21)),
 feeding:svg(water(20)+fill('M2 13c4-4 9-4 14-3l6-3-3 5 3 4-6-1.500c-5 2-10 2-14-1.500z','#5e7a45')+line('M3 6h9M6 3h9','#ffcf4a',1.8)),
 pack:svg([[7,14,.8],[17,14,.8],[12,8,1]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${fill('M-5-5l3 1.500h4L5-5l-.5 6L0 6l-4.500-5z','#a79c88')}<circle cx="-1.700" cy="-.3" r=".8" fill="#ffc23c"/><circle cx="1.700" cy="-.3" r=".8" fill="#ffc23c"/></g>`).join('')),
 callwild:svg('<circle cx="17" cy="7" r="5" fill="#f4e7b2" stroke="#5a4d1c" stroke-width=".8"/>'+fill('M3 21c0-5 2-8 5-10l1-7 2 3 4-2-2 5c0 5-1 8-2 11z','#8b8172')),
 thehunt:svg([[12,2,0],[21,18,120],[3,18,240]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})">${line('M0 0v5M-2.200 3 0 5.500 2.200 3','#ff6b4a',2)}</g>`).join('')+'<circle cx="12" cy="13" r="4" fill="none" stroke="#ffd257" stroke-width="1.800"/><circle cx="12" cy="13" r="1.200" fill="#ffd257"/>'),
 dinner:svg(fill('M4 22c-1-8 0-15 8-15s9 7 8 15z','#a1502c')+'<ellipse cx="12" cy="8" rx="7" ry="4.500" fill="#3a0f0c" stroke="#14191b"/>'+[...Array(7)].map((_,j)=>{const a=j*Math.PI/3.5;return fill(`M${(12+6.4*Math.sin(a)).toFixed(1)} ${(8+4*Math.cos(a)).toFixed(1)}L${(12+3.4*Math.sin(a+.2)).toFixed(1)} ${(8+2*Math.cos(a+.2)).toFixed(1)} ${(12+6.4*Math.sin(a+.45)).toFixed(1)} ${(8+4*Math.cos(a+.45)).toFixed(1)}z`,'#ffeccb','#3a0f0c',.4)}).join('')),
 spitter:svg(hex(8,8,'#8fd12f')+hex(14,11.4,'#a9e043')+hex(8,14.8,'#7ab51f')+fill('M18 15c2 2.500 3 4 3 5.300a3 3 0 0 1-6 0C15 19 16 17.500 18 15z','#c8f25a')),
 tinder:svg(fill('M12 2c4 4 7 7 7 12a7 7 0 0 1-14 0c0-3 1-4 3-6 0 2 1 3 2 3.500C9 7 10 4 12 2z','#ff7a1c','#5e1605')+'<text x="12" y="18.500" text-anchor="middle" font-family="Arial" font-weight="900" font-size="9" fill="#fff" stroke="#5e1605" stroke-width=".5">×2</text>'),
 honk:svg(goose(8.5,14,1)+line('M4 5 1.500 3.500M3 9.500H.8M9 3l.5-2.500M14 5l2-2M17 9l3-1','#ffd257',1.8)),
 goose:svg(fill('M2 9 12 11 22 5l-7 9-3 6-2-6z','#f7f6ef')+fill('M10.500 19l1.500 4 1.500-4z','#ff9a1f')+line('M4 14v5M20 13v5','#8fe0ff',1.6)),
 poop:svg(hex(7,9,'#4f7a2a')+hex(17,9,'#4f7a2a')+hex(12,18,'#4f7a2a')+fill('M7 18c-1-3 1-4 2.500-4C9 11.500 11 10.500 12 8c2 2 3 3 2.500 5 2 .5 3.500 2 2.500 5z','#9ad22e','#24400c')),
 pursuit:svg('<circle cx="12" cy="12" r="9.500" fill="none" stroke="#ff5a45" stroke-width="1.600" stroke-dasharray="4 3"/>'+line('M7 5c1 5 1 9-1 14M12 4.500c1 5 1 10-1 15M17 5c1 5 1 9-1 14','#fff',2.4)),
 stunroar:svg(fill('M2 9c1-4 5-5 8-3l2 3-3 1.500 2 2-2.500 1.500L10 17c-4 3-8 0-8-3z','#fff')+waves(10,11.5,'#7fd4f2')+line('M15 21h7M16.500 19l4 4','#ff5a45',1.8)),
 wrath:svg(fill('M2 15h20l-2 5H4z','#6d7478')+fill('M6 15l2-4h9l2 4z','#8b9398')+line('M13 1 9 9l4 1-3 6M6 4l3 4M19 3l-4 5','#fff',2)),
 squeeze:svg('<circle cx="12" cy="4.500" r="2.500" fill="#e2b48c" stroke="#14191b"/>'+fill('M9.500 7h5l-.5 15h-4z','#6b7550')+[10,14,18].map(y=>line(`M5.500 ${y+1.5}Q12 ${y-3.500} 18.500 ${y+1}`,'#2f3b16',4.6)+line(`M5.500 ${y+1.5}Q12 ${y-3.500} 18.500 ${y+1}`,'#86a03e',3)).join('')),
 jungleghost:svg('<g opacity=".55">'+line('M3 18c5-4 5 3 9 0s1-7 6-7','#9fc24a',3.4)+'</g>'+fill('M2 8q4-6 8-2-3 5-8 2zM14 5q3-5 8-2-2 5-8 2zM15 21q4-6 8-1-4 4-8 1z','#3f8c3a')+'<circle cx="19" cy="11" r="1" fill="#ffd257"/>'),
 coil:svg(fill('M2 16h20v4H2z','#5f686c')+fill('M6 12h11l3 4H4z','#8b9398')+[8,13,18].map(x=>line(`M${x-2.500} 21Q${x-3.500} 8 ${x+1.500} 9`,'#2f3b16',4.2)+line(`M${x-2.500} 21Q${x-3.500} 8 ${x+1.500} 9`,'#86a03e',2.7)).join('')),
 kick:svg(line('M4 2 9 9 3 15l8 3','#c78a4e',3.2)+line('M11 18l5-1.500M11 18l5 1M11 18l4 4','#e6b26d',2.2)+line('M18 8l4-2M18.500 12H23M18 21l4 1.500','#ffd257',1.8)),
 stampede:svg(line('M2 12h17M14 6l6 6-6 6','#ffd257',3)+line('M7 8 5 3M11 8l1-5M7 16l-2 5M11 16l1 5','#fff',1.6)),
 feed:svg(fill('M3 3c6 0 13 3 18 8L4 11z','#e6b26d')+fill('M4 14h15c-3 5-9 7-15 6z','#c98f4a')+'<circle cx="11" cy="12.500" r="2" fill="#e2b48c" stroke="#14191b"/><circle cx="7" cy="6.500" r="1" fill="#111"/>'),
 swarm:svg(water(21)+fill('M2 14c4-4 8-5 12-3l3-5 1 6 4 2-5 1c-4 4-10 4-15-1z','#7f9dab')+line('M20 7l2.500-2M17 4l0-3M21.500 10.500H24M13 5l-2-2.500','#ff8a2a',2))
}

// ------------------------------------------------------------------ timing
// Length of every action on screen and the moment its effect lands, in milliseconds.
export const wildBeat={
 strike:[760,300],rockon:[1900,1480],finalroar:[1500,520],enraged:[1300,500],
 deathroll:[1700,650],tailslap:[1050,430],feeding:[900,400],
 callwild:[1800,1100],thehunt:[1200,900],
 dinner:[1500,520],spitter:[1500,900],
 honk:[1700,500],goose:[900,250],poop:[1200,700],
 pursuit:[1250,480],stunroar:[1700,820],wrath:[1200,620],
 squeeze:[1500,620],tighten:[1000,480],coil:[1700,900],
 kick:[950,400],stampede:[700,200],feed:[1500,520],swarm:[1500,950],fall:[1200,0]
}
