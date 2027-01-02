import {factions,defs} from './definitions.js'

// ISO numeric feature IDs index the Natural Earth paths in world.json.
// Pins are coordinates in the 1200 by 620 Natural Earth projection.
const regions={
 GR:['300',677,184,'greece','greece'],
 MN:['496',902,140,'steppe','mongolia'],
 US:['840',307,170,'amazon','usa'],
 RU:['643',843,89,'snow','russia'],
 NP:['524',853,206,'highlands','nepal'],
 NZ:['554',1093,464,'grass','aotearoa','new-zealand'],
 SB:['090',1100,344,'guadalcanal','solomons'],
 MG:['450',745,380,'madagascar','madagascar']
}
export const territories={}
export function registerTerritory(name,f,region){
 const [feature,x,y,map,art,portrait=art]=region
 territories[f.territory]={id:f.territory,name,feature,x,y,map,flag:f.flag,flagAsset:f.flagAsset,
  portrait:`faction-${portrait}.jpg`,
  specialist:f.specialist,unitName:defs[f.specialist]?.name,heroes:f.heroes,ai:f.doctrines||name,art:'victory-'+art+(['aotearoa','russia'].includes(art)?'-2':'')+'.jpg'}
}
for(const [name,f] of Object.entries(factions))registerTerritory(name,f,regions[f.territory])
// Keep selection portraits independent of tactical and campaign victory art.
export const factionArt=Object.fromEntries(Object.values(territories).map(v=>[v.name,v.portrait]))
export const victoryArt=Object.fromEntries(Object.values(territories).map(v=>[v.name,v.art]))
export const avalon={id:'AV',name:'Avalon',x:490,y:191,map:'fort',flag:'⚑'}
export const maps={greece:'Greek Island',madagascar:'Madagascar — Black Gold',steppe:'Mongolian Steppe',amazon:'Amazon Frontier',grass:'Aotearoa River Valley',snow:'Arctic Outpost',highlands:'Himalayan Highlands',guadalcanal:'Guadalcanal',fort:'Siege Citadel',dutch:'Dutch Tulip Fields'}
export const modes={annihilation:'Annihilation',domination:'Domination',ctf:'Capture the Flag',siege:'Siege'}
