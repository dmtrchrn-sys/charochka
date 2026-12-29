const letters:Record<string,string>={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'}
export function fold(s:string){return s.toLowerCase().normalize('NFD').replace(/[а-яё]/g,x=>letters[x]).replace(/[^a-z0-9]/g,'')}
export function matchesText(raw:string,q:string){
 const a=fold(raw),b=fold(q)
 if(!b)return !q.trim()
 if(a.includes(b))return true
 if(a.replace(/\D/g,"")!==b.replace(/\D/g,"")||b.length<5||Math.abs(a.length-b.length)>1)return false
 const x=a.length>b.length?a:b,y=a.length>b.length?b:a
 let i=0
 while(i<y.length&&x[i]===y[i])i++
 return x.slice(i+1)===y.slice(i+(x.length===y.length?1:0))||x.slice(i,i+2).split('').reverse().join('')+x.slice(i+2)===y.slice(i)
}
export const alias:Record<string,string>={kozel:'козел',bochkarev:'бочкарев',gosser:'гессер',efes:'эфес',amstel:'амстел',lowenbrau:'ловенбрау',franziskaner:'францисканер',krusovice:'крушовице',brahma:'брахма',essa:'эсса',carling:'карлинг',tuborg:'туборг',bud:'бад',heineken:'хайнекен',guinness:'гиннесс',spaten:'шпатен',hoegaarden:'хугарден',stella:'стелла',paulaner:'пауланер',carlsberg:'карлсберг'}
export function matchesDrink(name:string,type:string|null|undefined,product:{brewery?:string|null,style?:string|null,country?:string|null,aliases?:readonly string[]|null}|undefined,q:string){
 return searchProduct(name,[type==='nonalcoholic'?'нулевка':null,product?.brewery,product?.style,product?.country,...product?.aliases||[]],q)
}
export function searchProduct(name:string,fields:(string|null|undefined)[],q:string){
 // Preserve the trade name before trying the colloquial alias for Жигулёвское.
 const literal=q.trim().replace(/^пиво\s+/i,'')
 if(/^жигули(?:\s|$)/i.test(literal)&&[name,...fields].some(x=>x&&fold(x).includes(fold(literal))))return true
 const word=normalizeQuery(q)
 const folded=fold(word)
 if(folded&&Object.prototype.hasOwnProperty.call(alias,folded)&&fold(name).startsWith(fold(alias[folded])))return true
 if(/^ovi$/i.test(fold(word)))return /^ovi(?:\s|$)/i.test(name)||fields.some(x=>x&&fold(x)==='ovi')
 if(word==='нулевка')return fields.includes('нулевка')||/б\/а|безалкогольн/i.test(name)
 const numbered=fold(word).match(/^([a-z]+)(\d+)(.*)$/)
 if(numbered&&matchesText('baltika',numbered[1])&&numbered[1].length>=6)return fold(name).match(/^baltika(\d+)/)?.[1]===numbered[2]&&fold(name).includes(numbered[3])
 if(word.includes(' ')){
  const hay=[name,...fields].map(x=>fold(x||''))
  if(word.split(/\s+/).every(t=>{const k=fold(t);return k&&!/\d/.test(k)&&hay.some(h=>h.includes(k)||Object.entries(alias).some(([en,ru])=>k===fold(ru)&&h.includes(en)))}))return true
 }
 return !word||word.length>=5&&name.split(/[^а-яёa-z0-9]+/i).some(token=>matchesText(token,word))||[name,...fields].some(x=>x&&matchesText(x,word))||Object.entries(alias).some(([en,ru])=>name.toLowerCase().includes(en)&&matchesText(ru,word))
}

const numbers:Record<string,string>={'нулевка':'0','ноль':'0','единица':'1','единичка':'1','двойка':'2','тройка':'3','четверка':'4','пятерка':'5','шестерка':'6','семерка':'7','восьмерка':'8','девятка':'9','десятка':'10'}
function normalizeQuery(q:string){
 return q.trim().toLowerCase().replace(/ё/g,'е').replace(/(^|\s)жигул[ьи](?=\s|$)/g,'$1жигулевское').replace(/^пиво\s+/,'').replace(/^балтик[иу]/,'балтика').replace(/^(балтика|baltika)\s+([а-я]+)(?=\s|$)/,(_,brand,n)=>brand+' '+(numbers[n]??n)).replace(/^маршан/,'моршан').replace(/^(балтика|baltika)\s*(?:номер|no\.?|n|#|№)\s*(?=\d)/,'$1')
}
export function searchRank(name:string,q:string){
 const a=fold(name),b=fold(normalizeQuery(q))
 const literal=q.trim().replace(/^пиво\s+/i,'')
 if(/^жигули(?:\s|$)/i.test(literal)&&a.startsWith(fold(literal)))return a===fold(literal)?0:1
 if(b.includes('zhigul')&&a==='zhigulevskoesvetloeryazan')return 0
 if(b&&Object.entries(alias).some(([en,ru])=>fold(ru)===b&&a.startsWith(en)))return 1
 return a===b?0:a.startsWith(b)?1:a.includes(b)?2:3
}
