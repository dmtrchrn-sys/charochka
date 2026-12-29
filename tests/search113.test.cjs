const {searchProduct:find,searchRank:rank}=require('../search.ts')
const assert=require('node:assert/strict')
const classic='Жигулёвское светлое (Рязань)'
for(const q of ['жигуль Рязань','рЯзань жигулевское','жигули','zhigul'])assert(find(classic,[],q),q)
assert(rank(classic,'жигуль Рязань')<rank('Жигулёвское нефильтрованное (Рязань)','жигуль Рязань'))
assert(!find('Жигулёвское Москва',[],'жигуль Рязань'))
assert(find('Балтика №3',[],'балтика тройка'))
assert(!find('Балтика №10',[],'балтика единичка'))
assert(find('Балтика №0',[],'балтика нулёвка'))
assert(find('Bud',[],'бад'))
assert(find('Velkopopovicky Kozel',[],'козёл'))
assert(find('Zero',['нулевка'],'нулёвка'))
assert(!find('Bud',[],'нулёвка'))
for(const title of ['Жигули Барное','Жигули Барное Безалкогольное','Жигули 1968','Жигули IPA нефильтрованное']){
 assert(find(title,[],title))
 assert(find(title,[],'жигули'))
 assert.equal(rank(title,title),0)
}
assert(!find('Жигули Барное',[],'Жигули 1968'))
