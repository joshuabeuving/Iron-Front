import {cp,mkdir,readdir} from 'node:fs/promises'
// Only browser modules and credited art belong in the static deployment.
// The rules adapter contains no server dependencies and also runs local solo games.
await mkdir('public/server',{recursive:true})
for(const file of await readdir('.')){
 if(file==='terrain'||file==='WORLD-ATLAS-LICENSE.txt'||file==='world.json'||/\.(js|css|html|ico|jpg|png|svg)$/.test(file))
  await cp(file,'public/'+file,{recursive:true})
}
await cp('server/rules.js','public/server/rules.js')
