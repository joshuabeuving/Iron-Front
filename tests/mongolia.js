import assert from 'node:assert/strict'
import {defs,validRoster,unitCost,available,unitStats} from '../definitions.js'
import {MN,RIDER,GHOST,warlord,hunter} from '../steppe.js'
import {miniature,gallop} from '../miniatures.js'
import {Box3} from 'three'
assert.deepEqual(defs.filter(d=>available(d.i,MN)).map(d=>d.i),[0,1,2,3,4,5,6,7,11,18])
assert.deepEqual([4,5,RIDER].map(i=>unitCost(i,MN)),[275,225,160])
assert.deepEqual(unitStats(5,hunter),[7,4,3,6])
assert(validRoster(defs.map(d=>+(d.i===RIDER)),MN,160))
assert(!validRoster(defs.map(d=>+(d.i===RIDER)),MN,159))
for(const [i,name] of [[4,warlord],[5,hunter],[RIDER,'Steppe Rider'],[GHOST,'Ghost Rider']]){
 const g=miniature(i,0,MN,name,{skin:0xbc8054,hair:0x201818,style:1,facial:1},'studio',true)
 gallop(g,1,1)
 assert(new Box3().setFromObject(g).max.y>1)
}
