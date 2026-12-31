import {STEPPE} from './steppe.js'
import {resolveTactical} from './orders.js'
import {territories as land,avalon} from './territories.js'
import {defs,hero,unitCost,available,most,ship} from './definitions.js'
import {dryReason} from './naval.js'

const sides=[0,1],pick=a=>a[Math.floor(Math.random()*a.length)]
export const levels=['Recruit','Veteran','Elite']
const modeList=['annihilation','domination','ctf']
function legal(ok,reason='Order unavailable'){
 if(!ok)throw Object.assign(Error(reason),{status:422})
}
const record=()=>({fought:0,won:0,lost:0,conquered:0,ceded:0,recruited:0,casualties:0,heroesLost:0,income:0,spent:0,peak:0,rounds:0})
export function newCampaign(){
 return {version:62,solo:false,difficulty:'Veteran',countries:[],nations:[null,null],owners:{},neutral:{},
  players:sides.map(()=>({money:1500,army:[],skipped:false,stats:record()})),round:0,turn:0,priority:null,
  pending:null,battle:null,seq:0,history:[],ledger:[],stage:'conquest',finished:false,winner:null,
  recent:[[],[]],votes:[false,false]}
}
export const owned=(c,s)=>c.countries.filter(id=>c.owners[id]===s)
export const income=(c,s)=>owned(c,s).length*250
const rank=c=>levels.indexOf(c.difficulty)
function roll(c){
 let a,b
 do{a=1+Math.floor(Math.random()*6);b=1+Math.floor(Math.random()*6)}while(a===b)
 c.roll=[a,b];c.turn=c.priority=a>b?0:1;c.round++
}
function credit(c,s,amount,reason,id){
 const p=c.players[s]
 legal(p.money+amount>=0,'Insufficient treasury')
 p.money+=amount
 c.ledger.push({round:c.round,side:s,amount,reason,id})
}
function peak(c){for(const i of sides)c.players[i].stats.peak=Math.max(c.players[i].stats.peak,owned(c,i).length)}
function initialize(c,s,m){
 legal(!c.round&&c.nations[s]===null&&(s===0||c.nations[0]))
 if(!s){
  const list=m.countries
  legal(Array.isArray(list)&&list.length>=2&&new Set(list).size===list.length&&list.every(id=>typeof id==='string'&&Object.hasOwn(land,id)),'Choose at least two countries')
  c.countries=list.slice()
  // Pages opened before the single setting still send the old steppe choice.
  c.wildlife=m.wildlife??m.packMode!=='off'
  legal(typeof c.wildlife==='boolean')
  legal(levels.includes(m.difficulty))
  c.difficulty=m.difficulty
 }
 legal(c.countries.includes(m.nation)&&!c.nations.includes(m.nation),'Select a different homeland')
 c.nations[s]=m.nation
 if(c.solo)c.nations[1]=pick(c.countries.filter(id=>id!==m.nation))
 if(!c.nations[1])return
 c.nations.forEach((id,i)=>c.owners[id]=i)
 const rest=c.countries.filter(id=>!c.nations.includes(id))
 for(let i=rest.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]
 }
 if(!c.solo&&rest.length%2){
  const id=rest.pop();c.owners[id]=null
  c.neutral[id]=assemble(c,native(id),1000,20,[],id,true)
 }
 rest.forEach((id,i)=>c.owners[id]=c.solo?1:i%2)
 roll(c);peak(c)
}
function choices(nation,holdings){
 const homeland=land[nation]
 const unlocks=new Set(holdings.map(id=>land[id].specialist))
 const specialist=new Set(Object.values(land).map(v=>v.specialist))
 return defs.filter(d=>d.persistent&&(specialist.has(d.i)?unlocks.has(d.i):available(d.i,homeland.name))).map(d=>{
  const src=specialist.has(d.i)?[nation,...holdings].find(id=>holdings.includes(id)&&land[id].specialist===d.i):nation
  return {i:d.i,name:hero(d)?homeland.heroes[defs.filter(hero).indexOf(d)]:d.name,nation:land[src].name,cost:unitCost(d.i,homeland.name)}
 })
}
const native=id=>choices(id,[id])
export function options(c,s){
 return c.stage!=='conquest'&&s===c.resistance?native(c.nations[s]):choices(c.nations[s],owned(c,s))
}
function newUnit(c,d){return {...d,id:'u'+(++c.seq)}}
export const unique=(army,d)=>army.filter(v=>hero(d)?v.name===d.name:v.i===d.i).length<most(d.i)
export const landForce=(c,s,target)=>c.players[s].army.filter(v=>!ship(v)||!dryReason(land[target].map))
// Naval units stay in reserve where there is no water to sail.
export const ashore=(c,d)=>ship(d)&&c.pending?dryReason(c.pending.map):''
function buy(c,s,i){
 const p=c.players[s],d=options(c,s).find(d=>d.i===i)
 legal(d&&unique(p.army,d),'Recruitment unavailable')
 const v=newUnit(c,d);credit(c,s,-v.cost,'Recruit',v.id)
 p.army.push(v);p.stats.spent+=v.cost;p.stats.recruited++
}
function refund(c,s,v,reason){
 const amount=Math.floor(v.cost/2)
 credit(c,s,amount,reason,v.id)
 return amount
}
// Reserve an exact, legal purchase path for the native neutral force.
// Repeatable regular units suffice to fill the remainder without duplicate heroes.
function assemble(c,menu,cash,slots,base,target,exact=false){
 const force=[],map=target==='AV'?avalon.map:land[target]?.map
 if(dryReason(map))menu=menu.filter(d=>!ship(d))
 const strength=rank(c)
 const fill=new Map([[0,0]])
 if(exact)for(let pts=1;pts<=cash;pts++){
  const n=Math.min(...menu.filter(d=>most(d.i)===Infinity&&fill.has(pts-d.cost)).map(d=>fill.get(pts-d.cost)+1))
  if(n<=slots)fill.set(pts,n)
 }
 while(slots-->0){
  const available=menu.filter(d=>d.cost<=cash&&unique([...base,...force],d)&&
   (!exact||fill.get(cash-d.cost)<=slots))
  if(!available.length)break
  function score(d){
   const count=base.concat(force).filter(v=>v.i===d.i).length
   const utility=(map===STEPPE&&land[target]?.heroes.includes(d.name)?3:0)+(d.i===land[target]?.specialist?6:0)+(map==='guadalcanal'&&d.kind==='amphibious'?4:0)+(d.kind==='naval'?2:0)
   return (d.cost/45+utility*strength+Math.random()*3)/(1+count)
  }
  const d=strength?available.map(d=>[score({...d,kind:defs[d.i].kind}),d]).sort((a,b)=>b[0]-a[0])[0][1]:pick(available)
  force.push(newUnit(c,d));cash-=d.cost
 }
 return force
}
function finishOpportunity(c){
 if(c.turn===c.priority){c.turn=1-c.turn;return}
 const amounts=sides.map(s=>income(c,s))
 for(const s of sides){
  credit(c,s,amounts[s],'Income')
  c.players[s].stats.income+=amounts[s];c.players[s].stats.rounds++
 }
 const last=c.history.at(-1)
 if(last?.round===c.round)last.income=amounts
 roll(c)
}
export const allowanceFor=(c,s)=>c.pending?.funds[s]||0
export const costOf=list=>list.reduce((sum,v)=>sum+v.cost,0)
export function force(c,s){
 const p=c.pending
 return [...c.players[s].army.filter(u=>p.selected[s].includes(u.id)),...p.temporary[s]]
}
function invasion(c,s,target){
 const stage=c.stage,final=stage!=='conquest',siege=stage==='avalon'
 if(!final)legal(c.countries.includes(target)&&c.owners[target]!==s&&c.players[s].army.length&&owned(c,s).length,'Choose a hostile territory and field an army')
 if(!final)legal(landForce(c,s,target).length,'Recruit a unit that can fight without water first')
 const defender=final?1-s:c.owners[target]
 const funds=sides.map(i=>final?siege&&i!==s?1000:1250:i===defender?500:0)
 c.pending={id:'b'+(++c.seq),target,stage,attack:s,defender,funds,map:siege?avalon.map:land[target].map,
  mode:siege?'siege':final?'annihilation':pick(modeList),ready:[false,false],selected:[[],[]],temporary:[[],[]]}
 c.turn=s
 if(defender===null)c.pending.ready[1-s]=true
}
function prepare(c,s,m){
 const p=c.pending
 legal(!p.ready[s]&&!c.battle,'Army already confirmed')
 const regular=c.stage==='conquest'
 if(m.op==='toggle'){
  legal(regular&&c.players[s].army.some(u=>u.id===m.idUnit))
  const list=p.selected[s],index=list.indexOf(m.idUnit)
  if(index<0){
   const reason=ashore(c,c.players[s].army.find(u=>u.id===m.idUnit))
   legal(!reason,reason);list.push(m.idUnit)
  }else list.splice(index,1)
 }else if(m.op==='temp'){
  const d=options(c,s).find(v=>v.i===m.i)
  legal(!d||!ashore(c,d),d&&ashore(c,d))
  legal(d&&costOf(p.temporary[s])+d.cost<=p.funds[s]&&unique(regular?c.players[s].army.concat(p.temporary[s]):p.temporary[s],d))
  p.temporary[s].push(newUnit(c,d))
 }else if(m.op==='removeTemp'){
  p.temporary[s]=p.temporary[s].filter(u=>u.id!==m.idUnit)
 }else if(m.op==='auto'){
  autoPrepare(c,s)
 }else{
  legal(m.op==='confirm'&&force(c,s).length>0,'Choose at least one unit')
  p.ready[s]=true
 }
 legal(force(c,s).length<=20,'Deploy at most 20 units')
}
function autoPrepare(c,s){
 const p=c.pending
 let army=c.stage==='conquest'?c.players[s].army.filter(v=>!ashore(c,v)):[]
 const reserve=rank(c)===2&&army.length>12&&owned(c,s).length>1?2:0
 const defending=p.funds[s]===500
 const weight=v=>v.cost+(v.i===land[p.target]?.specialist?130:0)+(p.mode==='ctf'&&defs[v.i].kind==='infantry'?50:0)
 army.sort((a,b)=>weight(b)-weight(a))
 p.selected[s]=army.slice(0,Math.min(defending?15:20,army.length-reserve)).map(v=>v.id)
 p.temporary[s]=assemble(c,options(c,s),p.funds[s],20-p.selected[s].length,army,p.target)
}
function skip(c,s){
 const player=c.players[s]
 const forced=!owned(c,s).length||!player.army.length&&options(c,s).every(v=>v.cost>player.money)
 legal(!player.skipped||forced,'Recruit and invade before skipping again')
 player.skipped=!forced
 finishOpportunity(c)
}
function computer(c){
 const s=1,p=c.players[s]
 if(c.pending){
  if(c.pending.ready[s])return
  autoPrepare(c,s);prepare(c,s,{op:'confirm'});return
 }
 const targets=c.countries.filter(id=>c.owners[id]!==s)
 if(!owned(c,s).length||!targets.length)return skip(c,s)
 const difficulty=rank(c)
 const weight=id=>{
  const d=land[id]
  return (options(c,s).some(v=>v.i===d.specialist)?0:4)+p.army.filter(v=>v.i===d.specialist).length*2+
   (id===c.nations[0]?difficulty:0)+(c.owners[id]===null?1:0)+Math.random()
 }
 const target=difficulty?targets.map(t=>[weight(t),t]).sort((a,b)=>b[0]-a[0])[0][1]:pick(targets)
 const danger=owned(c,s).length===1||c.players[0].army.length>p.army.length
 const reserve=danger?0:[0,80,180][difficulty]
 const planned=assemble(c,options(c,s),Math.max(0,p.money-reserve),Math.max(0,22-p.army.length),p.army,target)
 for(const d of planned)buy(c,s,d.i)
 if(!landForce(c,s,target).length){
  const cheap=options(c,s).find(d=>!ship(d)&&d.cost<=p.money)
  if(!cheap)return skip(c,s)
  buy(c,s,cheap.i)
 }
 invasion(c,s,target)
}
export function proceed(c){
 // Only advance an AI opportunity. Human preparation and tactics are stable pause points.
 if(!c.solo||c.finished||!c.round||c.battle)return
 for(let i=0;i<6&&(c.pending?!c.pending.ready[1]:c.turn===1);i++)computer(c)
}
export function strategic(c,s,m){
 legal(!c.finished&&!c.battle&&(!c.solo||s===0))
 if(!c.round){legal(m.op==='choose');initialize(c,s,m)}
 else if(c.pending)prepare(c,s,m)
 else{
  legal(c.turn===s&&c.stage==='conquest','Wait for your opportunity')
  const p=c.players[s]
  switch(m.op){
   case 'buy':buy(c,s,m.i);break
   case 'dismiss':{
    const j=p.army.findIndex(u=>u.id===m.idUnit)
    legal(j>=0);refund(c,s,p.army.splice(j,1)[0],'Dismissal');break
   }
   case 'invade':invasion(c,s,m.target);p.skipped=false;break
   case 'skip':skip(c,s);break
   default:legal(false)
  }
 }
 proceed(c)
}

function startBattle(c,game){
 const p=c.pending
 const neutral=p.defender===null
 p.seats=neutral?[p.attack,null]:sides.slice()
 const armies=p.seats.map(s=>{
  const list=s===null?c.neutral[p.target]:force(c,s)
  return {faction:land[s===null?p.target:c.nations[s]].name,force:list,
   picks:defs.map(d=>list.filter(u=>u.i===d.i).length)}
 })
 c.battle=game.deploy({map:p.map,mode:p.mode,attacker:p.seats.indexOf(p.attack),wildlife:c.wildlife??!(p.map==='steppe'&&c.packMode==='off')},armies)
 c.battle.battleId=p.id
}
function winner(b){
 if(/blue/i.test(b.winnerText))return 0
 if(/red/i.test(b.winnerText))return 1
 if(/draw/i.test(b.winnerText))return null
 const alive=sides.map(s=>b.units.some(v=>v.s===s&&v.hp&&v.campaignId))
 return alive[0]===alive[1]?null:alive[0]?0:1
}
function champion(c,s,outcome){
 c.finished=true;c.winner=s;c.outcome=outcome;c.stage='complete'
}
export function settle(c,id){
 const p=c.pending,b=c.battle
 legal(p&&p.id===id&&b?.finished&&b.battleId===id&&!c.history.some(h=>h.id===id),'Result already processed or battle unfinished')
 const tactical=winner(b),won=tactical===null?null:p.seats[tactical],taken=won===p.attack
 const loss=[[],[]],refunds=[0,0],dead=new Set(b.units.filter(v=>!v.hp&&v.campaignId).map(v=>v.campaignId))
 for(const s of p.seats){
  if(s===null)continue
  const player=c.players[s],stats=player.stats
  stats.fought++
  if(s===won)stats.won++
  else if(tactical!==null)stats.lost++
  player.army=player.army.filter(v=>{
   if(!dead.has(v.id))return true
   loss[s].push({id:v.id,name:v.name})
   stats.casualties++
   if(hero(v))stats.heroesLost++
   refunds[s]+=refund(c,s,v,'Casualty')
   return false
  })
 }
 if(p.defender===null){
  if(taken)delete c.neutral[p.target]
  else c.neutral[p.target]=c.neutral[p.target].filter(v=>!dead.has(v.id))
 }
 if(taken&&p.stage!=='avalon'){
  c.owners[p.target]=p.attack;c.players[p.attack].stats.conquered++
  if(p.defender!==null)c.players[p.defender].stats.ceded++
  peak(c)
 }
 const prev=c.history.at(-1)?.expenditure||[0,0]
 const expenditure=c.players.map(v=>v.stats.spent)
 c.history.push({id,round:c.round,stage:p.stage,attack:p.attack,defender:p.defender,target:p.target,
  mode:p.mode,winner:won,draw:tactical===null,taken,loss,refunds,expenditure,
  purchases:expenditure.map((v,i)=>v-prev[i]),income:[0,0],turns:b.round})
 c.pending=null;c.battle=null
 if(p.stage==='avalon'){
  c.avalonResult=taken?'Citadel captured':'Resistance held'
  if(taken)champion(c,p.attack,'Avalon conquered')
  else{
   c.stage='counterattack'
   invasion(c,c.resistance,c.nations[c.dominant])
  }
 }else if(p.stage==='counterattack'){
  c.counterResult=taken?'Empire collapsed':'Resistance defeated'
  champion(c,taken?c.resistance:c.dominant,c.counterResult)
 }else{
  const owner=sides.find(s=>owned(c,s).length===c.countries.length)
  if(owner!==undefined){
   c.stage='avalon';c.dominant=owner;c.resistance=1-owner
   invasion(c,owner,'AV')
  }else finishOpportunity(c)
 }
 proceed(c)
}
// The enclosing database transaction or local copy-on-write commits the whole
// transition, including a decisive battle, economy and next strategic priority.
export function campaignAction(c,s,m,engine){
 legal(c.version===62&&!c.finished&&(!c.solo||s===0))
 const playing=!!c.battle
 if(!playing)strategic(c,s,m)
 if(!c.pending?.ready.every(Boolean))return
 const p=c.pending,game=engine()
 if(!playing)startBattle(c,game)
 else{
  const b=c.battle
  legal(m.op==='order'&&p.seats[b.side]===s,'Inactive commander')
  c.battle=resolveTactical(game,b,b.side,m.order)
 }
 if(!c.battle.finished&&(c.solo||p.defender===null)&&c.battle.side===1)c.battle=game.computer(c.difficulty)
 c.battle.battleId=p.id
 if(c.battle.finished)settle(c,p.id)
}
export function campaignView(row,seat,summary,engine){
 const c=row.state,p=c.pending
 const turn=c.battle?p.seats[c.battle.side]:p?p.ready[seat]?1-seat:seat:!c.round?Number(!!c.nations[0]):c.turn
 const out={id:row.id,pin:row.pin,seat,revision:row.revision,joined:!!row.red,votes:c.votes,turn,solo:c.solo,
  nations:c.nations,counts:sides.map(s=>owned(c,s).length),stage:c.stage,round:c.round,finished:c.finished,target:p?.target,
  tactical:c.battle?{round:c.battle.round,phase:c.battle.phase}:null}
 if(summary)return out
 // Exclude the other side's purchase ledger, undeployed army and choices.
 const {battle,neutral,recent,ledger,seq,...rest}=c
 out.campaign={...rest,ledger:ledger.filter(t=>t.side===seat),players:c.players.map((v,i)=>i===seat?v:{stats:v.stats,count:v.army.length})}
 if(p){
  const hide=a=>a.map((v,i)=>i===seat?v:[])
  out.campaign.pending={...p,temporary:hide(p.temporary),selected:hide(p.selected)}
 }
 if(battle&&p.seats.includes(seat)){
  const game=engine()
  game.load(battle)
  out.role=p.seats.indexOf(seat);out.battle=game.view(out.role)
 }
 return out
}
