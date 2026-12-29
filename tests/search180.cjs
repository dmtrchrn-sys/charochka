const assert=require('node:assert/strict')
const {matchesDrink}=require('../search.ts')
for(const [n,q] of [['Моршанское светлое','маршанское'],['Хадыженское','hadyzhenskoe'],['Балтика №3','Балтика 3'],['Эсса','Essa'],['Essa','эсса']])assert(matchesDrink(n,'alcoholic',{},q),q)
assert(!matchesDrink('Балтика №30','alcoholic',{},'Балтика 3'))
