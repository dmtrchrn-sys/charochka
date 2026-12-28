const assert=require('node:assert/strict')
const {uniqueCatalog,primaryName,primaryId,minimumPrices,offerIds}=require('../duplicates.ts')
const {searchProduct}=require('../search.ts')
const main='0e8db81a-b8d3-4a41-b938-619a44cfe187',old='7f516bdf-6709-4eb8-a52d-41bf1e8b6e06'
const rows=[{id:main,name:'Лидское Пилснер'},{id:old,name:'Лiдскае Pilsner'},{id:'other',name:'Лидское Бархатное'}]
const products=uniqueCatalog(rows)
assert.equal(products.length,2)
assert.equal(uniqueCatalog(rows.slice(1)).length,2)
for(const query of ['Лiдскае Pilsner','Лідскае Pilsner','Лидское Пилснер','Лидское Pilsner'])assert(searchProduct(products[0].name,products[0].aliases,query))
assert.equal(primaryId(old),main)
assert.equal(primaryName(rows[1].name,'alcoholic'),rows[0].name)
assert.deepEqual(offerIds(main),[main,old])
assert.equal(minimumPrices([{product:main,price:155},{product:old,price:149.99}]).get(main),149.99)
