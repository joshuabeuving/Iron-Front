import {territories,avalon} from './territories.js'
let geography,zoom=1,x=0,y=0
const svgNS='http://www.w3.org/2000/svg'
function svg(name,attrs,parent){
 const e=document.createElementNS(svgNS,name)
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
 parent.append(e);return e
}
export async function worldMap(host,state,focus,select){
 const sea=svg('svg',{viewBox:'0 0 1200 620',role:'img','aria-label':'World territory ownership'},host)
 const group=svg('g',{},sea)
 const transform=()=>{
  x=Math.max(1200*(1-zoom),Math.min(x,0));y=Math.max(620*(1-zoom),Math.min(y,0))
  group.setAttribute('transform','translate('+x+' '+y+') scale('+zoom+')')
 }
 const change=(factor,px=600,py=310)=>{
  const was=zoom;zoom=Math.max(1,Math.min(7,zoom*factor))
  x=px-(px-x)*zoom/was;y=py-(py-y)*zoom/was;transform()
 }
 let drag,moved=false
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(sea.getScreenCTM().inverse())
 sea.onpointerdown=e=>{drag=point(e);moved=false;e.target.setPointerCapture(e.pointerId)}
 sea.onpointermove=e=>{
  if(!drag)return
  const p=point(e)
  if(!moved&&Math.hypot(p.x-drag.x,p.y-drag.y)<6)return
  moved=true;x+=p.x-drag.x;y+=p.y-drag.y;drag=p;transform()
 }
 sea.onpointerup=sea.onpointercancel=()=>drag=null
 sea.onwheel=e=>{e.preventDefault();const p=point(e);change(e.deltaY<0?1.3:1/1.3,p.x,p.y)}
 for(const [name,factor] of [['+',1.5],['−',1/1.5],['Reset',0]]){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>change(factor);host.append(b)
 }
 transform()
 for(let n=0;n<1200;n+=100)svg('path',{d:'M'+n+' 0v620M0 '+n+'h1200',stroke:'#21404a'},group)
 const players=Object.values(territories).filter(t=>state.countries.includes(t.id))
 const color=t=>['#347fc1','#be4844'][state.owners[t.id]]||'#747e81'
 geography??=fetch('world.json').then(r=>r.json()).catch(()=>{geography=null;return []})
 const paths=await geography
 if(!host.isConnected)return
 for(const [id,name,d] of paths){
  const t=players.find(v=>v.feature===id)
  const shape=svg('path',{d,fill:t?color(t):'#334349',stroke:focus===t?.id&&t?'#ffe19a':'#142629','stroke-width':t?1.5:.6},group)
  svg('title',{},shape).textContent=name
  if(t)shape.onclick=()=>{if(!moved)select(t.id)}
 }
 for(const t of [...players,avalon]){
  const pin=svg('g',{transform:'translate('+t.x+' '+t.y+')',style:'cursor:pointer'},group)
  svg('circle',{r:20,fill:t===avalon?'#866538':color(t),stroke:t.id===focus?'#ffda67':'#e5e9d9','stroke-width':3},pin)
  svg('text',{'text-anchor':'middle',y:7,fill:'white','font-size':18,'font-weight':800},pin).textContent=t.id
  pin.onclick=()=>{if(!moved)select(t.id)}
 }
}
