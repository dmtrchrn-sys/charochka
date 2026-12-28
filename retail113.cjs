// Input is the visible text of the product page with whitespace collapsed.
function rusbirOffer(text) {
 const block=text.split('Поделиться ').pop().split('Фактическое количество')[0]
 const price=block.match(/ (\d+) руб\. \/шт Цена указана с учетом скидки 7% за регистрацию/)
 if (!price || block.includes('Нет в наличии') || !/В наличии \([1-9]\d*\)/.test(block)) return null
 return Number(price[1]) || null
}
module.exports={rusbirOffer}
