const assert=require('node:assert/strict')
const {photos}=require('../catalogPhotos.ts')
assert(Object.keys(photos).length>=1000)
for(const [id,url] of Object.entries(photos)){
 assert.match(id,/^[0-9a-f-]{36}$/)
 assert.equal(new URL(url).protocol,'https:')
 assert(!url.includes('dummy_site_product'))
}
const {priceGroups}=require('../prices.ts')
const offer={region:'Москва',store_name:'А',ml:500,package:'банка',terms:'обычная',rub:100,observed:'2026-12-27'}
assert.equal(priceGroups([offer,{...offer,terms:'ориентир сети',rub:1}],true).length,2)
