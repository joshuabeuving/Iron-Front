import {MN} from './steppe.js'
// Both online APIs and the local campaign accept orders through this boundary.
// The tactical engine validates paths, visibility, ability costs and targeting.
const movement=new Set(['veil','embark','exit','pair','separate'])
const combat=new Set(['veil','attack','structure','house','clear','split','ability','deploy'])
function check(ok,status=422,message='Order unavailable'){
 if(!ok)throw Object.assign(Error(message),{status})
}
function changes(b){
 return JSON.stringify([b.side,b.phase,b.round,b.finished,b.units.map(v=>
  [v.q,v.r,v.hp,v.buried,v.used,v.spent,v.command,v.carrier,v.partner,v.cool,v.deployed,v.frozen,v.veil,v.challenge,v.s,v.rooted,v.disabled,v.harried,v.frenzy,v.immobile,v.honked,v.grip,v.hasteUntil,v.wounds]),b.effects.length,b.props])
}
export function resolveTactical(game,battle,seat,m){
 check(battle&&!battle.finished&&battle.side===seat,403,'Waiting for the other player')
 check(m&&m.round===battle.round&&m.phase===battle.phase&&m.revision===battle.revision,409,'Stale order')
 if(m.order!=='next'){
  const u=battle.units.find(v=>v.uid===m.id)
  check(u&&u.s===seat&&u.hp&&!u.carrier,403,'Unavailable unit')
  check(Number.isInteger(m.rot)&&m.rot>=0&&m.rot<6)
  // The rules engine permits combat movement only for a valid retreat.
  check(m.order==='move'||m.order==='ability'&&[battle.f1,battle.f2][seat]===MN&&u.i===5&&m.a===2&&battle.phase===0||(battle.phase===0?movement:combat).has(m.order))
 }
 game.load(battle)
 const next=game.order(m,seat)
 // Wildlife may end the battle by eliminating the last troop.
 check(next.phase!==2||next.finished,409,'Neutral turn incomplete')
 check(changes(next)!==changes(battle))
 return next
}
