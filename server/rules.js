import {createGame} from '../game.js'

// No GPU, timers or shared globals on the server. Each request owns a fresh board.
export function rules(){
 const elements=new Map(),noop=()=>{}
 const node=()=>({value:'',textContent:'',style:{},after:noop,append:noop,appendChild:noop,addEventListener:noop})
 const document={...node(),body:node(),head:node(),createElement:node,getElementById(id){
  if(!elements.has(id))elements.set(id,node())
  return elements.get(id)
 }}
 return createGame({document,window:node(),location:{search:''},innerWidth:0,innerHeight:0,devicePixelRatio:1,
  renderer:{domElement:node(),setPixelRatio:noop,setAnimationLoop:noop,shadowMap:{}}})
}
