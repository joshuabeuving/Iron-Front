import {endpoint,transaction} from '../server/http.js'
import {campaigns} from '../server/campaigns.js'
export default endpoint(campaigns(transaction))
