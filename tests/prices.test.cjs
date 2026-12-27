const assert=require('node:assert/strict')
const {priceGroups}=require('../prices.ts')
const make=(store_name,rub,extra={})=>({store_name,rub,region:'Москва',ml:450,package:'банка',terms:'обычная',observed:'2026-12-27',...extra})
const a=[make('А',89),make('Б',101),make('А',200,{observed:'2026-12-25'}),make('В',400,{ml:500}),make('А',65,{terms:'акция'}),make('В',85,{package:'бутылка'}),make('А',90,{region:'Московская область, Химки'}),make('А',35,{region:'не указан'})]
assert.equal(priceGroups(a,true).length,4)
assert.equal(priceGroups(a,true)[0].median,95)
assert.equal(priceGroups(a.concat(make('Г',900)),true)[0].median,101)
assert.equal(priceGroups(a,false)[0].median,90)
assert.equal(priceGroups([],false).length,0)

assert.equal(priceGroups(a)[0].median,90)
assert.equal(priceGroups(a)[0].offers.length,3)
