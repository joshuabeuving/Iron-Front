import {newCampaign,campaignAction,campaignView} from './campaign.js'
import {rules} from './server/rules.js'

const prefix='iron.solo.'
export const localIds=()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
export function localRead(id,summary=false){
 const row=JSON.parse(localStorage.getItem(prefix+id))
 if(row?.state?.version!==62)throw Error('Missing or incompatible campaign')
 return campaignView(row,0,summary,rules)
}
export function localWrite(id,revision,msg){
 const key=prefix+id
 const row=JSON.parse(localStorage.getItem(key))||{state:{...newCampaign(),solo:true},revision:0,id}
 if(row.revision!==revision||row.state.version!==62)throw Error('Campaign changed. Reopen the latest save.')
 campaignAction(row.state,0,msg,rules)
 row.revision++
 if(row.state.battle)row.state.battle.revision=row.revision
 const result=campaignView(row,0,false,rules)
 localStorage.setItem(key,JSON.stringify(row))
 return result
}
export function localClear(id){localStorage.removeItem(prefix+id)}
