const assert=require('node:assert/strict')
const {dailyFeed,dailyTotal}=require('../dailyFeed.ts')
process.env.TZ='Europe/Moscow'
const r={author:'a',kind:'checkin',beer:'Один',quantity:2,consumed_volume_ml:500,created_at:'2025-01-01T21:01:00Z'}
const data=[{...r,id:'1',consumed_at:'2025-01-01T20:55:00Z'},{...r,id:'2',kind:'review'},
 {...r,id:'3'},{...r,id:'4',author:'b',created_at:'2025-01-01T20:58:00Z'},
 {...r,id:'5',created_at:'2025-01-01T20:57:00Z',quantity:1,beer_type:'nonalcoholic',consumed_volume_ml:330},
 {...r,id:'6',created_at:'2025-01-01T20:00:00Z',consumed_volume_ml:null}]
const posts=dailyFeed(data)
assert.deepEqual(posts.map(p=>p.entries.map(e=>e.id)),[['1','5','6'],['2'],['3'],['4']])
assert.deepEqual(dailyTotal(posts[0].entries),{portions:5,ml:1330,missing:2,zero:1})
assert.equal(dailyFeed(data.slice(1)).at(-1).key,posts[0].key)
assert.equal(data.length,6)
