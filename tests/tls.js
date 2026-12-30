import {strict as assert} from 'node:assert'
import {X509Certificate} from 'node:crypto'
import pg from 'pg'
import {connectionOptions} from '../server/http.js'
const host='aws-0-eu-west-2.pooler.supabase.com'
const options=connectionOptions('postgres://player:a%23b@'+host+':6543/postgres?pgbouncer=true&sslmode=require')
const client=new pg.Client(options)
assert.equal(client.host,host)
assert.equal(client.port,6543)
assert.equal(client.password,'a#b')
assert.equal(client.ssl.rejectUnauthorized,true)
assert(client.ssl.ca.length>1)
const root=new X509Certificate(client.ssl.ca.at(-1))
assert.equal(root.fingerprint256,'80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA')
assert(root.ca&&Date.parse(root.validTo)>Date.now())
assert(!connectionOptions('postgres://localhost/postgres').ssl)
assert(!connectionOptions('postgres://db.supabase.co.example.org/postgres').ssl)
console.log('Supabase CA, pg URL parsing, hostname scope and certificate verification passed')
