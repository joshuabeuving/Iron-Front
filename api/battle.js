import {endpoint,transaction} from '../server/http.js'
import {service} from '../server/store.js'
export default endpoint(service(transaction))
