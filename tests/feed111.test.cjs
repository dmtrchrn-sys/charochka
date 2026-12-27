const assert=require('node:assert/strict')
const {searchProduct,searchRank}=require('../search.ts')
const names=['Балтика №1 Лёгкий лагер','Балтика №3 Классическое','Балтика №7 Мягкое','Балтика №0','Балтика №10']
for(const q of ['Балтика 3','Балтика № 3','балтики 3','Baltika #3','пиво Балтика номер 3'])assert.deepEqual(names.filter(n=>searchProduct(n,['Балтика'],q)),[names[1]])
assert.deepEqual(names.filter(n=>searchProduct(n,[],'балтика 1')),[names[0]])
assert(searchProduct('Моршанское светлое',[],'маршанское'))
for(const q of ['OVI','ови']){assert(searchProduct('OVI Original',[],q));assert(!searchProduct('Velkopopovicky Kozel',[],q))}
assert(searchRank('Рязанское мягкое','рязанское')<searchRank('Жигулёвское Рязанское','рязанское'))
