import {campaigns} from './campaigns.js'
// Dev only. Local, durable Postgres with the same SQL as Supabase.
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {endpoint} from './http.js'
import {service} from './store.js'
const db=new PGlite(process.env.IRON_TEST_DB||'./.local-db')
await db.exec(await readFile('migrations/061_battles.sql','utf8'))
await db.exec(await readFile('migrations/062_campaigns.sql','utf8'))
const world=endpoint(campaigns(cb=>db.transaction(cb)))
const api=endpoint(service(cb=>db.transaction(cb)))
const types={json:'application/json',js:'text/javascript',html:'text/html',css:'text/css',jpg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml',ico:'image/x-icon'}
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname
  if(path==='/api/battle'||path==='/api/campaign'){
   let body=''
   for await(const part of req){body+=part;if(body.length>16000)throw Error()}
   req.body=JSON.parse(body)
   return await (path.endsWith('campaign')?world:api)(req,res)
  }
  const file=path==='/'?'index.html':path.slice(1)
  if(file!=='server/rules.js'&&!/^(terrain\/)?[\w.-]+$/.test(file)||!Object.hasOwn(types,file.split('.').at(-1)))throw Error()
  res.setHeader('Content-Type',types[file.split('.').at(-1)])
  res.end(await readFile(file))
 }catch{res.statusCode=404;res.end()}
})
server.listen(Number(process.env.PORT||3061),'127.0.0.1',()=>console.log('Listening',server.address().port))
process.on('SIGTERM',async()=>{server.close();await db.close();process.exit()})
