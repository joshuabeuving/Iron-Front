import {rules} from './rules.js'
import {service} from './store.js'
import {newCampaign,campaignAction,campaignView} from '../campaign.js'
export function campaigns(transaction){
 return service(transaction,'campaigns',newCampaign,
  (state,seat,msg)=>campaignAction(state,seat,msg,rules),
  (row,seat,summary)=>campaignView(row,seat,summary,rules),62)
}
