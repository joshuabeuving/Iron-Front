// Fixed-position engagements isolate Medusa's choices. Both sides use real orders,
// visibility, terrain, cooldowns and timing. Neither team moves to exploit the test.
import {stage,unit,shoot,send,copy} from './madagascar-kit.js'
import {gorgon,MEDUSA} from '../greece.js'
const original={...gorgon}
const settings={light:{hp:8,move:3,range:4,venom:3,depth:2,stone:1,resist:3,cool:[4,4,6],damage:1,cluster:2,spacing:2},standard:{},hard:{hp:12,move:5,range:6,venom:5,depth:4,stone:3,resist:5,cool:[2,2,4],damage:2,cluster:3,spacing:4}}
const groups={infantry:['Assault','Assault','Assault'],armour:['Tank','Motorcycle','Amphibious APC'],heroes:['Boris','Maxim'],mixed:['Assault','Tank','Medic'],defensive:['Medic','Engineer','Assault'],aggressive:['Gulag Warrior','Assault','Gulag Warrior'],range:['Recon','Recon','Recon'],greek:['Leonidas','Alexandra','Hoplite Commando'],status:['Gulag Warrior','Boris','Maxim']}
const saved=Math.random
for(const [variant,config] of Object.entries(settings)){
 Object.assign(gorgon,original,config)
 for(const [kind,army] of Object.entries(groups)){
  const total={rounds:0,loss:0,disabled:0,turns:0,repeat:0,gaze:0,gorgonVenom:0,curse:0,kills:0}
  const games=+(process.env.GAMES||12)
  for(let seed=1;seed<=games;seed++){
   let x=seed*7741;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
   const row=kind==='range'?12:kind==='defensive'?9:kind==='aggressive'?6:7
   let b=stage(kind==='greek'?'Greece':'Russia','USA',[...army.map((n,j)=>[n,0,16+j,row]),['Assault',1,30,17]],{map:'greece',wildlife:true,round:1})
   const monster=()=>b.units.find(v=>v.i===MEDUSA)
   monster().max=monster().hp=gorgon.hp
   const hp=()=>b.units.filter(v=>v.s===0).reduce((n,v)=>n+v.hp,0)
   const start=hp(),previous={}
   while(b.round<=8&&monster().hp&&hp()&&!b.finished){
    b=send({...b,phase:1,priority:0,side:1},{order:'next'})
    total.rounds++
    const a=monster().lastAction
    if(a?.round===b.round-1)total[a.k]++
    while(b.phase===0&&!b.finished)b=send(b,{order:'next'})
    if(b.side===1&&!b.finished)b=send(b,{order:'next'})
    if(b.finished)break
    for(let i=0;i<army.length&&monster().hp;i++){
     const v=unit(b,i)
     if(!v.hp)continue
     total.turns++
     if(v.hellas?.stone>=b.round){total.disabled++;if(previous[i]===b.round-2)total.repeat++;previous[i]=b.round;continue}
     try{b=shoot(b,monster().uid,i)}catch(err){if(err.status!==422)throw err}
    }
   }
   total.loss+=start-hp();if(!monster().hp)total.kills++
  }
  console.log(JSON.stringify({variant,kind,games,...total}))
 }
}
Math.random=saved
