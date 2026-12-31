import {pictures} from './retro.js'
import {habitats} from './wildlife.js'
import {territories as land,avalon,maps,modes} from './territories.js'
import {worldMap} from './worldmap.js'
import {saves} from './saves.js'
import {localIds,localRead,localWrite,localClear} from './solo.js'
import {options,owned,income,levels,force,costOf,unique,ashore,landForce} from './campaign.js'
import {skillsFor,hero,unitStats,weaponRange,ship} from './definitions.js'
import {naval} from './naval.js'
import {inspectAbility} from './abilities.js'

const country=id=>id==='AV'?avalon:land[id]
const label=id=>id?country(id).flag+' '+country(id).name:'Unassigned'
const team=s=>['Blue','Red'][s]||'Neutral'
function describe(r){
 const mine=r.turn===r.seat&&!r.finished
 const place=r.target?' · '+country(r.target).name:''
 return {mine,text:(r.solo?'Solo':'Online')+' · '+r.nations.map((id,i)=>label(id)+' ('+r.counts[i]+')').join(' / ')+
  '\nRound '+r.round+' · '+r.stage+place+(r.tactical?' · Battle round '+r.tactical.round:'')+
  '\n'+(r.finished?'Campaign finished':!r.solo&&!r.joined?'Waiting for opponent':mine?'Your turn':"Opponent’s turn")}
}
function node(parent,tag,text='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e
}
function button(parent,text,fn,reason='',cls=''){
 const b=node(parent,'button',text,cls);b.disabled=!!reason;b.title=reason;b.onclick=fn
 if(reason)b.setAttribute('aria-description',reason)
 return b
}
export function command({preview,play,home}){
 const $=id=>document.getElementById(id)
 const root=$('command'),bar=$('saveBar')
 let row,tab='Map',focus=null,solo=false,busy=false,playing=false,localId
 const network=saves('campaign',render,quit,describe)
 function quit(){
  row=null;playing=solo=false;root.hidden=bar.hidden=true;root.replaceChildren();home()
 }
 function exit(){if(network.active)network.leave();else quit()}
 function soloBar(){
  bar.hidden=false
  $('saveSeat').textContent='Solo · '+(row?.round||1)
  $('saveSeat').onclick=()=>{if(!playing){tab='History';draw()}}
  $('leaveSave').onclick=quit
  $('saveNote').textContent='Campaign saved';$('saveNote').className='saved'
 }
 async function send(op,data={}){
  if(busy||network.busy)return
  if(!solo)return network.send(op,data)
  const id=localId,revision=row?.revision||0
  busy=true;root.inert=true
  $('saveNote').textContent='Saving…'
  try{
   const write=()=>localWrite(id,revision,{op,...data})
   const result=navigator.locks?await navigator.locks.request('iron-'+id,write):write()
   if(id!==localId||!solo)return
   render(result);soloBar()
  }catch(e){
   $('saveNote').textContent='Save failed — action not confirmed'
   alert(e.message)
  }finally{busy=false;root.inert=false}
 }
 function frame(title,subtitle=''){
  $('menu').hidden=true;root.hidden=false;root.replaceChildren()
  const header=node(root,'header')
  const h=node(header,'div')
  node(h,'small','IRON FRONT  /  WORLD DOMINANCE')
  node(h,'h1',title)
  if(subtitle)node(h,'p',subtitle)
  return header
 }
 function menu(){
  row=null;solo=false;bar.hidden=true;tab='Map';focus=null
  frame('World Dominance','Two powers. One campaign. A final stand on Avalon.')
  const panel=node(root,'div','','dispatch choices')
  button(panel,'New Solo Campaign',()=>{solo=true;localId=crypto.randomUUID();create()})
  button(panel,'Continue Solo Campaign',()=>library(false))
  button(panel,'Online Multiplayer Campaign',()=>network.menu())
  button(panel,'My Campaigns',()=>library(true))
  button(panel,'Campaign Rules',guide)
  button(panel,'Back to Main Menu',quit)
 }
 function library(all){
  frame(all?'My Campaigns':'Continue Solo Campaign')
  const list=node(root,'div','','dispatch')
  for(const id of localIds()){
   try{
    const r=localRead(id,true),description=describe(r)
    const card=node(list,'article',description.text,description.mine?'turn':'')
    button(card,'Resume',()=>{solo=true;localId=id;render(localRead(id));soloBar()})
    button(card,'Clear',()=>{if(confirm('Permanently remove this local campaign?')){localClear(id);library(all)}})
   }catch{node(list,'p','Incompatible campaign '+id.slice(0,8))}
  }
  if(!list.children.length)node(list,'p','No local campaigns saved on this browser.')
  if(all)button(list,'Online campaign saves',()=>{network.menu();$('mySaves').click()})
  button(list,'Back',menu)
 }
 function guide(){
  frame('Campaign Rules')
  const p=node(root,'div','','dispatch')
  node(p,'p',`Start with 1,500 points. Each strategic round begins with a D6 priority roll. Ties reroll. Each side may invade once, anywhere. Defending never uses your invasion. Skip at most once in a row unless recovery is forced.

Each territory pays 250 points after both turns. Buy troops for your permanent army and take up to 20 into battle. Captured countries unlock their infantry. Heroes stay native even when you lose your homeland. Survivors return fully healed. Casualties and dismissals refund half the original price, rounded down.

The defender gets 500 temporary points. Neutral garrisons and final scenarios have separate budgets. Choose formations after the mode is drawn. Defeat or a draw keeps the territory with the defender.

Hold every participating territory to besiege Avalon with 1,250 against 1,000. If the resistance survives, it counterattacks your homeland. Both armies get 1,250 and the winner takes the campaign. A draw favours the defender.

Solo saves live in this browser. Online saves use a separate campaign PIN. Tap the PIN for your private recovery code.`)
  button(p,'Back',menu)
 }
 function create(){
  const s=row?.seat||0
  frame('Choose your homeland',s?'Red · choose a different homeland from Blue.':'Select at least two participants. Solo pits your homeland against one unified empire.')
  const panel=node(root,'div','','dispatch')
  const ids=s?row.campaign.countries:Object.keys(land)
  const choices=[]
  if(!ids.length){node(panel,'p','Waiting for Blue to register the participating countries.');return}
  for(const id of ids){
   const line=node(panel,'label')
   const box=document.createElement('input');box.type='checkbox';box.checked=true;box.disabled=!!s;line.append(box)
   line.append(' '+label(id)+' · '+maps[land[id].map]);choices.push([id,box])
   box.onchange=refresh
  }
  node(panel,'h3','Original nationality')
  const nation=node(panel,'select');nation.id='homeland'
  const diff=node(panel,'select');diff.id='difficulty'
  if(!s)for(const d of levels)diff.add(new Option(d+' AI',d))
  diff.value='Veteran';diff.hidden=!!s
  const wildlife=node(panel,'label','Wildlife '),nature=document.createElement('input');nature.type='checkbox';nature.id='campaignWildlife'
  nature.checked=s?row.campaign.wildlife!==false:true;nature.disabled=!!s;wildlife.append(nature)
  const species=node(panel,'p');species.id='campaignNature'
  const start=button(panel,'Confirm homeland',()=>send('choose',{nation:nation.value,difficulty:diff.value,countries:chosen(),wildlife:nature.checked}),'','primary')
  const err=node(panel,'p')
  const chosen=()=>choices.filter(x=>x[1].checked).map(x=>x[0])
  function refresh(){
   species.textContent=[...new Set(chosen().map(id=>land[id].map))].filter(m=>habitats[m]).map(m=>maps[m]+': '+habitats[m].text).join('. ')
   const old=nation.value;nation.replaceChildren()
   for(const id of chosen())if(id!==row?.nations[0])nation.add(new Option(label(id),id))
   if([...nation.options].some(o=>o.value===old))nation.value=old
   start.disabled=chosen().length<2;err.textContent=start.disabled?'Choose at least two countries.':''
  }
  refresh()
  if(solo)button(panel,'Back',menu)
 }
 function render(r){
  const before=row
  row=r
  const c=r.campaign
  if(r.battle){
   root.hidden=true
   play({...r,seat:r.role},playing,order=>send('order',{order}),()=>busy||network.busy)
   playing=true
   return
  }
  if(playing||before&&before.campaign.history.length<c.history.length)tab=c.finished?'Map':'History'
  if(c.pending?.id!==before?.campaign.pending?.id&&c.pending)tab='Invasion'
  playing=false
  if(!c.nations[r.seat])return create()
  if(!c.round){frame('Waiting for Red','Share campaign PIN '+r.pin+'. Your homeland is '+label(c.nations[0])+'.');return}
  focus=c.countries.includes(focus)||focus==='AV'?focus:c.nations[r.seat]
  draw()
 }
 function draw(){
  const c=row.campaign,s=row.seat,p=c.players[s],b=c.pending
  const scroll=root.scrollTop
  const h=frame(c.finished?label(c.nations[c.winner])+' wins the world':'Strategic round '+c.round,
   'Priority '+team(c.priority)+' · D6 '+c.roll.join(' / ')+'  |  '+(c.finished?c.outcome:row.turn===s?'Your turn':team(row.turn)+' to act'))
  if(c.finished)h.style.backgroundImage='linear-gradient(90deg,#091318 15%,#09131850),url('+pictures(land[c.nations[c.winner]].art)+')'
  const strip=node(root,'div','','resources')
  for(const i of [0,1])node(strip,'div',team(i)+' · '+label(c.nations[i])+(c.solo&&i?' · '+c.difficulty+' AI':'')+'\n'+owned(c,i).length+(owned(c,i).length===1?' territory':' territories')+' · +'+income(c,i)+'/round',i?'red':'blue')
  node(strip,'div','Treasury '+p.money+' pts\nArmy '+p.army.length+' · Reserve '+(p.army.length-(b?.selected[s].length||0)))
  if(c.finished||c.avalonResult)node(root,'p',[c.finished?team(c.winner)+' · '+label(c.nations[c.winner]):'',c.avalonResult,c.counterResult].filter(Boolean).join(' · '))
  if(b)node(root,'p',team(b.attack)+' → '+label(b.target)+' · '+team(b.defender)+' defence · '+modes[b.mode]+' · '+maps[b.map]+(row.tactical?' · Battle round '+row.tactical.round:''),'alert')
  const nav=node(root,'nav')
  const tabs=['Map',...(b?['Invasion']:[]),...(!c.finished?['Recruit','Army']:[]),'History','Statistics']
  if(!tabs.includes(tab))tab='Map'
  for(const t of tabs)button(nav,t,()=>{tab=t;draw();root.scrollTop=0},'',tab===t?'active':'')
  if(c.finished)button(nav,'Main Menu',exit)
  const content=node(root,'main')
  const blocked=c.finished?'Campaign complete':b?'Complete the pending battle':c.turn!==s?'Wait for your strategic turn':''
  if(tab==='Map'){
   const grid=node(content,'div','','atlas')
   const host=node(grid,'div','','sea')
   worldMap(host,c,focus,id=>{focus=id;draw()})
   const box=node(grid,'aside','','dispatch')
   const region=country(focus),owner=c.owners[focus]
   const reason=blocked||(focus==='AV'?'Avalon unlocks after total conquest':owner===s?'Already controlled':!p.army.length?'Recruit a permanent unit first':focus!=='AV'&&!landForce(c,s,focus).length?'No open water here. Recruit a land unit first.':!owned(c,s).length?'Recovery required':'')
   node(box,'h2',label(focus))
   const img=node(box,'img')
   img.src=pictures('terrain/field-'+region.map+'.webp');img.alt=maps[region.map]+' battlefield';img.className='homeland'
   node(box,'p',maps[region.map]+' · '+(focus==='AV'?(c.stage==='conquest'?'Locked':'Final stronghold'):team(owner)+' control'+(owner===null?' · No income':' · 250 pts/round')+'\nNative forces · '+region.name+'\nUnlocks '+region.unitName))
   if(!c.finished){
    button(box,'Launch Invasion',()=>send('invade',{target:focus}),reason,'primary')
    if(reason)node(box,'small',reason)
    const skipped=p.skipped&&owned(c,s).length&&(p.army.length||options(c,s).some(v=>v.cost<=p.money))
    button(box,'Skip Invasion',()=>{if(confirm('End this strategic opportunity?'))send('skip')},blocked||(skipped?'You skipped last time':''))
    if(skipped)node(box,'small','Recruit and invade before skipping again.')
   }
   const list=node(content,'nav')
   for(const id of [...c.countries,'AV'])button(list,label(id),()=>{focus=id;draw()},'',id===focus?'active':'')
  }else if(tab==='History'){
   for(const v of [...c.history].reverse()){
    const item=node(content,'article','','dispatch')
    node(item,'h3','Round '+v.round+' · '+label(v.target)+' · '+modes[v.mode])
    node(item,'p',team(v.attack)+' vs '+team(v.defender)+' · '+(v.draw?'Draw':team(v.winner)+' victory')+(v.taken?' · Captured':' · Held')+'\nBlue / Red · losses '+v.loss.map(a=>a.length).join(' / ')+' · refunds '+v.refunds.join(' / ')+' · spending '+v.purchases.join(' / ')+' · income '+v.income.join(' / '))
   }
   if(!c.history.length)node(content,'p','No invasions resolved yet.')
   const l=node(content,'details');node(l,'summary','Treasury ledger')
   for(const v of c.ledger.slice().reverse())node(l,'p','R'+v.round+' · '+v.reason+' '+(v.amount>0?'+':'')+v.amount)
  }else if(tab==='Statistics'){
   const t=node(content,'table')
   for(const [key,text] of Object.entries({fought:'Battles',won:'Wins',lost:'Defeats',conquered:'Conquests',ceded:'Lost territories',recruited:'Recruited',casualties:'Units lost',heroesLost:'Heroes lost',income:'Income',spent:'Expenditure',peak:'Peak territories',rounds:'Rounds completed'})){
    const tr=node(t,'tr');node(tr,'th',text)
    for(const i of [0,1])node(tr,'td',team(i)+' '+c.players[i].stats[key])
   }
  }else if(tab==='Invasion'&&b){
   if(b.ready[s])node(content,'p',row.tactical?'The opposing force is fighting neutral defenders.':'Army confirmed. Waiting for the other commander.')
   else{
    const budget=b.funds[s]-costOf(b.temporary[s]),size=force(c,s).length
    const box=node(content,'div','','dispatch')
    node(box,'h2',size+' / 20 deployed · '+budget+' temporary points')
    node(box,'p',b.stage!=='conquest'?'Scenario only. Permanent troops remain in reserve.':'Choose troops below. Temporary defenders disappear after combat.')
    button(box,'Auto select',()=>send('auto'))
    button(box,'Confirm army',()=>send('confirm'),size?'':'Choose troops first','primary')
    const grid=node(content,'div','','forces')
    if(b.stage==='conquest')for(const v of p.army){
     const checked=b.selected[s].includes(v.id)
     button(grid,(checked?'✓ ':'+ ')+v.name+' · '+v.id+' · '+v.nation,()=>send('toggle',{idUnit:v.id}),checked?'':ashore(c,v)||(size>=20?'Deployment full':''),checked?'active':'')
    }
    for(const v of b.temporary[s])button(grid,'− Temporary '+v.name,()=>send('removeTemp',{idUnit:v.id}))
    if(b.funds[s])recruits(content,c,s,true,budget,size>=20?'Deployment full':'')
   }
  }else if(tab==='Recruit')recruits(content,c,s,false,p.money,blocked)
  else{
   const grid=node(content,'div','','forces')
   for(const v of p.army){
    const card=node(grid,'article','','dispatch')
    node(card,'h3',v.name+' · '+v.id)
    node(card,'p',v.nation+' · '+v.cost+' pts · '+(b?.selected[s].includes(v.id)?'Deployed':'Reserve'))
    button(card,'Dismiss · +'+Math.floor(v.cost/2),()=>{if(confirm('Dismiss '+v.name+' permanently?'))send('dismiss',{idUnit:v.id})},blocked)
   }
   if(!p.army.length)node(grid,'p','Recruit your first troops.')
  }
  root.scrollTop=scroll
 }
 function recruits(host,c,s,temp,cash,blocked){
  if(blocked)node(host,'p',blocked)
  const grid=node(host,'div','','forces')
  for(const v of options(c,s)){
   const box=node(grid,'article','','dispatch')
   node(box,'h3',v.name+' · '+v.cost)
   node(box,'small',v.nation+(hero(v)?' · Unique hero':ship(v)?' · ⚓ Naval · One per army':''))
   const [move,atk,def,hp]=unitStats(v.i,v.name)
   node(box,'p','HP '+hp+' · Move '+(ship(v)?naval.land+' land / '+naval.water+' water':move)+' · ATK '+atk+' · DEF '+def+' · Range '+weaponRange(v))
   const reason=blocked||temp&&ashore(c,v)||(cash<v.cost?'Insufficient points':!unique([...(c.stage==='conquest'?c.players[s].army:[]),...(c.pending?.temporary[s]||[])],v)?'Already recruited':'')
   button(box,temp?'Mobilise':'Recruit',()=>send(temp?'temp':'buy',{i:v.i}),reason,'primary')
   button(box,'Inspect',()=>{
    const d=$('abilityCard')
    d.replaceChildren();node(d,'h2',v.name);d.append(preview(v.i,s,v.nation,v.name))
    skillsFor(v.name,v.i).forEach((name,a)=>button(d,name,()=>inspectAbility(v,a,'',null)))
    button(d,'Back',()=>d.close());d.showModal()
   })
   if(reason)node(box,'small',reason)
  }
 }
 $('worldStart').onclick=menu
 return {menu}
}
