import pg from 'pg'
import {requireInput} from './store.js'
let pool
export async function transaction(fn){
 if(!pool){
  const url=process.env.POSTGRES_URL
  if(!url)throw new Error('Database unavailable')
  pool=new pg.Pool({connectionString:url,max:2,idleTimeoutMillis:5000,connectionTimeoutMillis:8000,allowExitOnIdle:true})
  pool.on('error',()=>{})
 }
 const c=await pool.connect()
 try{
  await c.query('BEGIN')
  const result=await fn(c)
  await c.query('COMMIT')
  return result
 }catch(e){await c.query('ROLLBACK');throw e}
 finally{c.release()}
}
export const endpoint=handle=>async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Type','application/json')
 try{
  requireInput(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json'),405)
  requireInput(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host,403)
  requireInput(JSON.stringify(req.body||{}).length<16000,413)
  const result=await handle(req.body,req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress||'unknown')
  res.end(JSON.stringify(result))
 }catch(err){
  res.statusCode=Number.isInteger(err.status)?err.status:503
  res.end(JSON.stringify({error:err.status?err.message:'Storage unavailable. Retrying…'}))
 }
}
