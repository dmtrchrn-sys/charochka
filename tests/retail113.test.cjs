const assert=require('node:assert/strict')
const {rusbirOffer}=require('../retail113.cjs')
const card='Сорт 195 руб. /шт Цена указана с учетом скидки 7% за регистрацию '
const related=' Фактическое количество товара может отличаться. Другой сорт В наличии (8)'
assert.equal(rusbirOffer(card+'Нет в наличии'+related),null)
assert.equal(rusbirOffer(card+'В наличии (0)'+related),null)
assert.equal(rusbirOffer(card+'В наличии (2)'+related),195)
