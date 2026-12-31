// Append-only network slots. Unit stats follow move / attack / defence / HP.
export const MN='Mongolia', STEPPE='steppe', RIDER=18,GHOST=19,SNAKE=20,WOLF=21,WORM=22
export const warlord='Temüjin', hunter='Baatar'
export const steppeFaction={territory:'MN',flag:'🇲🇳',color:'#1967a7',homeland:STEPPE,
 heroes:[warlord,hunter],nativeHeroesOnly:true,specialist:RIDER,recruitUnlock:[RIDER],
 doctrines:{defensive:"Nature’s Ambush",balanced:'Steppe Warfare',aggressive:'Phantom Horde'}}
export const balance={
 blast:1,arrowHit:4,triple:3,evasion:.75,ghostSight:5,ghostReach:3,possession:5,charge:5,fear:2,
 snakeReach:3,venom:4,control:5,capture:4,escape:.25,blastSave:4,trail:2,
 pack:{count:3,sight:6,damage:1},worm:{sight:4,damage:3,range:1,emergeEvery:2,undergroundHit:4},
}
export const steppeRows=[
 [RIDER,'Steppe Rider','infantry',160,[10,4,3,4],8,['triple','wind','indirect'],[3,0,0],['Triple Threat','Like the Wind','No Obstacles']],
 [GHOST,'Ghost Rider','companion',0,[10,0,0,1],0,['spectral','scout','possess'],[0,0,0],['Spectral Body','Spectral Scout','Possession']],
 [SNAKE,'Venomous Snake','companion',0,[5,1,2,2],2,['snakeHide','venom'],[0,0],['Camouflage','Venomous Bite']],
 [WOLF,'Steppe Wolf','beast',0,[9,3,2,3],1,['hunt'],[0],['Pack Hunt']],
 [WORM,'Mongolian Death Worm','beast',0,[5,5,4,12],balance.worm.range,['erupt'],[0],['Eruption']]
]
export const steppeHeroes={
 [warlord]:{cost:275,hp:7,move:10,atk:5,range:12,keys:['spirit','lance','fear'],cool:[5,4,4]},
 [hunter]:{cost:225,hp:6,move:7,atk:4,range:10,keys:['garden','gaia','mole'],cool:[4,5,4]}
}
export const mounted=u=>u?.i===RIDER||u?.name===warlord||u?.i===GHOST
export const acceptsBuff=u=>u?.i!==RIDER
export const steppeBriefs={
 'Steppe Rider':['Mounted archer. Standard TNT Arrow targets any hex within 8 and all six neighbours. Independent 4+ for 1 HP, friendly fire included. No outside buffs or extra actions. Ordinary healing works.','Three arrows at one enemy ground vehicle, one 4+ roll each for 1 HP. Structures take 3 guaranteed damage. No splash.','Direct vehicle fire needs a natural 6. 75% chance to dodge a nuclear or air strike into a free adjacent hex.','Both bow attacks ignore cover, terrain and line of sight. They do not detect hidden troops.'],
 [warlord]:['The Warlord · AKM and cavalry lance.','Summon a spectral scout within 3. Invulnerable scout reveals enemies and mines within 5. Possess adjacent regular infantry on 5+. One spirit, roaming or possessing a host. Recharge starts on banishment.','Choose an approach and retreat, up to 5 steps each. Hit a vehicle for 2 on 1–2, 3 on 3–4 or 4 on 5–6. Entry hazards apply. No MP cost.','All adjacent enemies lose 1 HP and retreat up to 2 steps. With priority, suppress attacks for this round.'],
 [hunter]:['The Beastmaster · Composite bow and hide mantle.','Conceal a venomous snake within 3. One active snake.','Neutral beasts ignore Baatar. On 4+ control one neutral creature above 25% HP. Control ends at 25% or death. Recharge on release or failure.','Dig or surface without using an action or restoring movement. Move under land, leaving trails. No attacks or objectives below ground. Blast hits on 4+ for 1 HP. Strategic strikes hit normally. Recharge on surfacing.'],
 'Ghost Rider':['Temporary spectral scout.','Invulnerable. Cannot attack, block passage or capture.','Reveals hidden units and mines within 5.','One chance to take an adjacent enemy regular or specialist infantry on 5+. Preserves HP and actions. Failure or host death banishes the spirit.'],
 'Venomous Snake':['Temporary ambush companion.','Hidden unless adjacent or detected.','Lunge up to 2 against enemy infantry or heroes for 1 HP. Unless healed, on 4+ lose 1 more next round.'],
 'Steppe Wolf':['Steppe wildlife.','Hunts lone troops within 6. Adjacent bite deals 1 HP.'],
 'Mongolian Death Worm':['Mythical wildlife.','Patrols underground, surfaces to strike adjacent ground targets for 3 HP. Detection radius 4.']
}
export const settings={natural:'Natural · Wolf pack',mythical:'Mythical · Death Worm',extreme:'Extreme · Both',off:'Disabled'}
export function steppeHex(q,r,rand){
 const x=Math.min(q,34-q),y=Math.min(r,24-r)
 const building=[[8,7],[9,8],[10,7],[14,2],[15,3]].some(([a,b])=>x===a&&y===b)
 const open=x<4||[5,12].includes(y)||x===17||building||y===9&&x===15
 const n=rand(x,y,367)
 return {building,river:false,bridge:false,fence:false,farm:false,tree:!open&&n>.975,
  rock:!open&&n<.071,bush:!open&&n>.9&&n<=.975}
}
export const gobi=(q,r)=>Math.cos((q-17)*.35)+Math.sin(Math.abs(r-12)*.54)+Math.abs(r-12)*.14>1.5
