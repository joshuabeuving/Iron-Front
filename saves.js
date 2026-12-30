// The private capability never enters a URL, a log, or an opponent's view.
export function saves(type,onState,onLeave,describe){
 const $=id=>document.getElementById(id)
 const key=pin=>'iron.'+type+'.'+pin, read=pin=>JSON.parse(localStorage.getItem(key(pin))||'null')
 const write=(pin,data)=>localStorage.setItem(key(pin),JSON.stringify(data))
 const title=type==='battle'?'Battle':'Campaign'
 let current,pending,timer,epoch=0,delay=2500
 const dialog=$('savedGames'),bar=$('saveBar')
 const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
 const note=(msg,ok=false)=>{const el=$('saveNote');el.textContent=msg;el.classList.toggle('saved',ok)}
 function schedule(){
  clearTimeout(timer)
  if(current&&!document.hidden&&!current.finished&&!pending)timer=setTimeout(poll,delay)
 }
 async function call(data){
  const res=await fetch('/api/'+type,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
  if(res.status>=500)throw Error('Connection lost')
  const result=await res.json()
  if(!res.ok)throw Object.assign(Error(result.error),{status:res.status})
  return result
 }
 function apply(row,force=false){
  const previous=current
  current=row
  $('saveSeat').textContent=row.pin+' · '+(row.seat?'Red':'Blue')
  $('saveSeat').title='Private recovery code and recent events'
  $('saveSeat').onclick=()=>{
   const details=$('saveDetails')
   details.querySelector('code').textContent=read(row.pin).token
   details.querySelector('pre').textContent=(row.battle?.savedLog||[]).map(l=>'R'+l.round+' · '+l.text).join('\n')
   details.showModal()
  }
  if(force||!previous||!row.battle||row.battle.revision!==previous.battle?.revision)onState(row,force,previous)
  note(title+' saved',true);delay=row.turn===row.seat?12000:2500;schedule()
 }
 async function poll(){
  const c=current
  if(!c||document.hidden||pending)return
  try{
   const r=await call({op:'poll',pin:c.pin,id:c.id,revision:c.revision,token:read(c.pin).token})
   if(c!==current||pending)return
   if(!r.unchanged)return apply(r)
   note(title+' saved',true)
   delay=Math.min(30000,Math.floor(delay*1.35))
  }catch(e){
   if(current!==c||pending)return
   if([403,404].includes(e.status)){leave();return}
   note('Connection lost — retrying');delay=6000
  }
  schedule()
 }
 async function send(op,data={}){
  if(pending||!current)return
  const {pin,id,revision}=current
  const local=read(pin)
  const request=local.pending||{op,id,pin,revision,action:crypto.randomUUID(),...structuredClone(data)}
  try{write(pin,{...local,pending:request})}catch{note('Save failed — browser storage full');return}
  pending=request
  document.body.classList.add('saving')
  clearTimeout(timer);note('Saving…')
  const stamp=epoch
  for(let i=0;stamp===epoch;i++){
   try{
    const row=await call({...request,token:local.token})
    if(epoch!==stamp)return
    write(pin,{token:local.token,id})
    pending=null;document.body.classList.remove('saving')
    apply(row)
    return
   }catch(e){
    if(stamp!==epoch)return
    if(e.status){
     let latest
     try{latest=await call({op:'resume',id,pin,token:local.token})}catch{}
     if(stamp!==epoch)return
     write(pin,{token:local.token,id})
     pending=null;document.body.classList.remove('saving')
     if(latest)apply(latest,true)
     note('Save failed — action not confirmed. '+e.message);schedule();return
    }
    note('Connection lost — retrying')
    await new Promise(resolve=>setTimeout(resolve,Math.min(15000,1000*2**i)))
   }
  }
 }
 function leave(){
  if(pending&&!confirm('An order is unconfirmed. Leave and retry it on resume?'))return false
  epoch++;current=pending=null;clearTimeout(timer);bar.hidden=true
  document.body.classList.remove('saving');onLeave();return true
 }
 async function open(pin,code='',resume=false){
  const status=$('saveError')
  if(!/^\d{3}$/.test(pin)){status.textContent='Enter exactly three digits.';return}
  try{
   const old=read(pin)
   const token=code||old?.token||Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
   if(!/^[a-f0-9]{64}$/.test(token))throw Error('Check your private recovery code.')
   if(!old&&!code)write(pin,{token})
   status.textContent='Connecting…'
   dialog.inert=true
   const row=await call({pin,token,op:code?'recover':old?.id||resume?'resume':'join',id:code?undefined:old?.id})
   const retry=old?.pending&&row.id===old.id&&token===old.token
   write(pin,retry?old:{token,id:row.id})
   dialog.close();bar.hidden=false;epoch++
   apply(row,true)
   if(retry)send(old.pending.op)
  }catch(e){
   if(e.status===404&&!code){localStorage.removeItem(key(pin));status.textContent='This save was cleared. Enter the PIN again to start or join.'}
   else status.textContent=e.status?e.message:'Could not connect. Check the code, browser storage and connection.'
  }finally{dialog.inert=false}
 }
 async function list(){
  const out=$('savedList')
  out.replaceChildren()
  const records=Object.keys(localStorage).filter(k=>k.startsWith(key(''))).map(k=>k.slice(-3)).filter(pin=>read(pin)?.id)
  if(!records.length)out.textContent='No saved '+title.toLowerCase()+'s on this device.'
  for(const pin of records){
   const local=read(pin),req={token:local.token,id:local.id,pin}
   const card=document.createElement('article')
   out.append(card)
   try{
    const r=await call({...req,op:'summary'})
    const {mine,text}=describe(r)
    card.className=mine?'myTurn':''
    card.textContent=pin+' · '+text+' '
    const vote=r.votes[r.seat]
    const label=vote?'Cancel deletion':r.finished||!r.joined?'Clear':r.votes[1-r.seat]?'Approve deletion':'Request deletion'
    card.append(document.createElement('br'),button('Resume',()=>open(pin,'',true)),button(label,async()=>{
     if(!confirm(label+' for '+pin+'?'))return
     try{
      const answer=await call({...req,op:vote?'cancelDelete':'delete',revision:r.revision,action:crypto.randomUUID()})
      if(answer.deleted)localStorage.removeItem(key(pin))
      list()
     }catch{$('saveError').textContent='Save changed. Refresh the list.'}
    }))
   }catch(e){
    card.textContent=pin+(e.status===404?' · Cleared':' · Offline')
    if(e.status===404)localStorage.removeItem(key(pin))
   }
  }
 }
 function menu(){
  $('saveError').textContent='';$('savedList').replaceChildren()
  $('saveTitle').textContent='Online '+title
  $('joinSave').textContent='Enter '+title+' PIN'
  $('mySaves').textContent='My '+title+'s'
  $('pin').value=$('recovery').value=''
  $('joinSave').onclick=()=>open($('pin').value,$('recovery').value.trim())
  $('mySaves').onclick=list
  $('leaveSave').onclick=leave
  dialog.showModal()
 }
 window.addEventListener('beforeunload',event=>{if(pending){event.preventDefault();event.returnValue=true}})
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)poll()})
 window.addEventListener('online',poll)
 return {menu,send,leave,get active(){return !!current},get busy(){return !!pending}}
}
