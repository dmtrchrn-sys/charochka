const assert=require('node:assert/strict')
const {portionSizes,portionCounts,defaultQuantity,draftQuantity,canRepeatPortion}=require('../portions.ts')
assert.deepEqual(portionCounts,[1,2,3,4,5])
assert.deepEqual(portionSizes,[330,500,1000])
assert.equal(defaultQuantity,1)
for(const quantity of portionCounts){
 assert.equal(draftQuantity(String(quantity)),quantity)
 for(const consumed_volume_ml of portionSizes)assert.ok(canRepeatPortion({quantity,consumed_volume_ml}))
}
for(const quantity of [-1,0,1.5,6,1000,NaN]){
 assert.equal(draftQuantity(quantity),1)
 assert.equal(canRepeatPortion({quantity,consumed_volume_ml:500}),false)
}
assert.equal(draftQuantity(undefined),1)
assert.equal(canRepeatPortion({quantity:2,consumed_volume_ml:450}),false)
assert.equal(canRepeatPortion({quantity:null,consumed_volume_ml:330}),true)
assert.equal(canRepeatPortion({quantity:1}),false)
