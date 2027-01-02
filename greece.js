// Append-only tactical protocol ids. Medusa has a separate, unconvertible kind.
export const GR='Greece',ISLE='greece',HOP=33,MEDUSA=34,LEO='Leonidas',ALEX='Alexandra'
export const hellenic={territory:'GR',flag:'🇬🇷',flagAsset:'greece.svg',color:'#2163ab',homeland:ISLE,
 heroes:[LEO,ALEX],nativeHeroesOnly:true,specialist:HOP,recruitUnlock:[HOP],
 motto:'Spartan formations control the streets. Drive the enemy into hazards, seal a pass with spears or lead a charge through fire.',
 doctrines:{defensive:'Bronze Phalanx',balanced:'Aegean Guard',aggressive:'Wrath of the Gods'}}
export const greek=u=>u?.i===HOP||u?.name===LEO||u?.name===ALEX
export const divine=u=>u?.i===MEDUSA
export const portraits={'Hoplite Commando':'faction-greece.jpg',Leonidas:'victory-greece.jpg',Alexandra:'alexandra.jpg',Medusa:'medusa.jpg'}
export const gorgon={hp:10,move:4,range:5,venom:4,depth:3,stone:2,curse:1,resist:4,ticks:2,damage:1,cool:[3,3,5,0,0],cluster:2,spacing:3}
export const greekRows=[
 [HOP,'Hoplite Commando','infantry',115,[6,4,3,4],10,['sparta','wallGuard','revenge'],[3,4,0],['THIS IS SPARTA!','Shield Wall','Spartan Revenge']],
 [MEDUSA,'Medusa','myth',0, [gorgon.move,0,4,gorgon.hp],0,['gaze','gorgonVenom','curse','stoneCold','divine'],gorgon.cool,['Petrifying Gaze','Serpent Venom',"Gorgon's Curse",'Stone Cold','Divine Will']]
]
export const greekHeroes={
 Leonidas:{cost:230,move:6,hp:8,atk:4,def:3,range:6,cool:[5,0,3],keys:['spears','lastSpartan','sprint']},
 Alexandra:{cost:215,move:6,hp:6,atk:4,def:3,range:9,cool:[4,5,5],keys:['rally','athens','fury']}
}
export const greekSkills={Leonidas:['Call to Spears','Last Stand','Spartan Sprint'],Alexandra:['Come to My Aid!','Fire of Athens','Spartan Fury']}
export const greekBriefs={
 'Hoplite Commando':['G3A3 rifle and fixed bayonet.','Kick an adjacent enemy on foot 3 hexes. Non-swimmers drown. Solid impact costs 1 HP. Strike houses for 1, ignite barrels or collide with troops (50% each for 1).','Absorb damage through the round. Instant death still applies.','30% chance to return 1 HP per damaging enemy attack.'],
 Leonidas:['Dory spear or Akontion javelin.','Raise permanent spears within 12. Infantry die, heroes survive on 4+, other survivors move aside. Blocks movement only.','At each quarter of lost health, accuracy rises from 50% to 60/70/80%, damage from 2 to 2/3/4 and javelin reach from 6 to 7/8/9.','Choose a destination up to 5 movement points away, then a target. Sprint and strike in one action.'],
 Alexandra:['EMP cord sling, range 9. On damage, stun infantry on 4+, heroes on 5+, vehicles on 6. Xiphos deals 2 in melee and causes bleeding. A ready medic within 2 prevents the delayed point at the end of the next movement phase.','Regular infantry within 5 advance into formation for free. They keep their actions.','Ignite the single ring at distance 3 for 2 rounds. Allies also burn.','For 2 rounds, you and allied troops on foot within 5 ignore fire and gain +1 basic damage. Mounted Independence applies.'],
 Medusa:['Neutral Gorgon of the temple. No basic attack.','Petrify one ground troop or vehicle within 5 for 2 rounds. Heroes resist on 4+. Lose 1 HP on release.','Venom within 4 deals 1 HP each round for 2 rounds to troops on foot.','A rotating three-hex-deep cone turns troops and vehicles to stone for one round. Heroes resist on 4+.','Statues block movement and provide cover.','This mythological entity can never be tamed or converted.']
}
export function lastStand(u){
 const tier=Math.min(3,Math.max(0,4-Math.ceil(4*u.hp/u.max)))
 return {chance:50+tier*10,damage:[2,2,3,4][tier],range:6+tier}
}
export const barrels=[[8,7],[26,7],[12,10],[22,10],[12,17],[22,17],[8,18],[26,18]]
export function greekHex(q,r,rand){
 const x=Math.abs(q-17),y=Math.abs(r-12),coast=q<2||q>32||r<2||r>22||x+y>23
 const river=coast||x===15&&[6,7,17,18].includes(r)
 const beach=!river&&(x>=14||y===10||x+y>=22)
 const building=!river&&(x===3&&[9,11,13,15].includes(r)||x===1&&[9,15].includes(r)||x===6&&[10,14].includes(r)||x===8&&[6,18].includes(r))
 const street=!river&&x<=6&&y<=4&&!building
 const edge=!river&&!building&&!street&&!beach&&x<13&&x>3&&![5,12,19].includes(r)&&!barrels.some(([a,b])=>q===a&&r===b)
 const n=rand(x,r,22),tree=edge&&n>.77,rock=edge&&n<.09,bush=edge&&!tree&&!rock&&n<.19
 return {river,beach,street,bridge:false,tree,rock,bush,building,farm:false,barn:false,fence:false}
}
export const empThreshold=(isVehicle,isHero)=>isVehicle?6:isHero?5:4
export const hitsWithSpear=(roll,u)=>roll<=lastStand(u).chance
