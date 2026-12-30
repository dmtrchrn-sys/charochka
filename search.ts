const letters:Record<string,string>={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'}
// Names, tokens and fields repeat across keystrokes. Bound memory for long sessions.
const foldedText=new Map<string,string>()
export function fold(s:string){
 const saved=foldedText.get(s)
 if(saved!==undefined)return saved
 const value=s.toLowerCase().normalize('NFD').replace(/[а-яё]/g,x=>letters[x]).replace(/[^a-z0-9]/g,'')
 if(s.length<=160){
  if(foldedText.size>=12000)foldedText.clear()
  foldedText.set(s,value)
 }
 return value
}
export function matchesText(raw:string,q:string){
 const a=fold(raw),b=fold(q)
 if(!b)return !q.trim()
 if(a.includes(b))return true
 if(b.length<5||Math.abs(a.length-b.length)>1||a.replace(/\D/g,"")!==b.replace(/\D/g,""))return false
 const x=a.length>b.length?a:b,y=a.length>b.length?b:a
 let i=0
 while(i<y.length&&x[i]===y[i])i++
 return x.slice(i+1)===y.slice(i+(x.length===y.length?1:0))||x.slice(i,i+2).split('').reverse().join('')+x.slice(i+2)===y.slice(i)
}
export const alias:Record<string,string>={kozel:'козел',bochkarev:'бочкарев',gosser:'гессер',efes:'эфес',amstel:'амстел',lowenbrau:'ловенбрау',franziskaner:'францисканер',krusovice:'крушовице',brahma:'брахма',essa:'эсса',carling:'карлинг',tuborg:'туборг',bud:'бад',heineken:'хайнекен',guinness:'гиннесс',spaten:'шпатен',hoegaarden:'хугарден',stella:'стелла',paulaner:'пауланер',carlsberg:'карлсберг'}
const aliases=Object.entries(alias)
const brandsBySpelling=new Map(aliases.map(([en,ru])=>[fold(ru),en]))
export function matchesDrink(name:string,type:string|null|undefined,product:{brewery?:string|null,style?:string|null,country?:string|null,aliases?:readonly string[]|null}|undefined,q:string){
 return searchProduct(name,[type==='nonalcoholic'?'нулевка':null,product?.brewery,product?.style,product?.country,...product?.aliases||[]],q)
}
export function searchProduct(name:string,fields:(string|null|undefined)[],q:string){
 // Preserve the trade name before trying the colloquial alias for Жигулёвское.
 const {word,folded,literal,terms,matchingBrands,numbered}=prepareQuery(q)
 if(literal&&[name,...fields].some(x=>x&&fold(x).includes(literal)))return true
 if(folded&&Object.prototype.hasOwnProperty.call(alias,folded)&&fold(name).startsWith(fold(alias[folded])))return true
 if(folded==='ovi')return /^ovi(?:\s|$)/i.test(name)||fields.some(x=>x&&fold(x)==='ovi')
 if(word==='нулевка')return fields.includes('нулевка')||/б\/а|безалкогольн/i.test(name)
 if(numbered&&matchesText('baltika',numbered[1])&&numbered[1].length>=6)return fold(name).match(/^baltika(\d+)/)?.[1]===numbered[2]&&fold(name).includes(numbered[3])
 if(terms){
  const hay=[name,...fields].map(x=>fold(x||''))
  if(terms.every(({key,brand})=>hay.some(h=>h.includes(key)||(brand&&h.includes(brand)))))return true
 }
 return !word||word.length>=5&&name.split(/[^а-яёa-z0-9]+/i).some(token=>matchesText(token,word))||[name,...fields].some(x=>x&&matchesText(x,word))||matchingBrands.some(([en])=>name.toLowerCase().includes(en))
}

const numbers:Record<string,string>={'нулевка':'0','ноль':'0','единица':'1','единичка':'1','двойка':'2','тройка':'3','четверка':'4','пятерка':'5','шестерка':'6','семерка':'7','восьмерка':'8','девятка':'9','десятка':'10'}
function normalizeQuery(q:string){
 return q.trim().toLowerCase().replace(/ё/g,'е').replace(/(^|\s)жигул[ьи](?=\s|$)/g,'$1жигулевское').replace(/^пиво\s+/,'').replace(/^балтик[иу]/,'балтика').replace(/^(балтика|baltika)\s+([а-я]+)(?=\s|$)/,(_,brand,n)=>brand+' '+(numbers[n]??n)).replace(/^маршан/,'моршан').replace(/^(балтика|baltika)\s*(?:номер|no\.?|n|#|№)\s*(?=\d)/,'$1')
}

// Both filtering and ranking reuse the same query for every row.
function compileQuery(q:string){
 const word=normalizeQuery(q),folded=fold(word)
 const raw=q.trim().replace(/^пиво\s+/i,'')
 const literal=/^жигули(?:\s|$)/i.test(raw)?fold(raw):''
 const keys=word.split(/\s+/).map(fold)
 const terms=keys.length>1&&keys.every(k=>k&&!/\d/.test(k))
  ?keys.map(key=>({key,brand:brandsBySpelling.get(key)})):null
 return {q,word,folded,literal,terms,numbered:folded.match(/^([a-z]+)(\d+)(.*)$/),
  matchingBrands:aliases.filter(([,ru])=>matchesText(ru,word)),brand:brandsBySpelling.get(folded)}
}
let lastQuery:ReturnType<typeof compileQuery>|undefined
function prepareQuery(q:string){
 if(lastQuery?.q!==q)lastQuery=compileQuery(q)
 return lastQuery
}
export function searchRank(name:string,q:string){
 const a=fold(name),{folded:b,literal,brand}=prepareQuery(q)
 if(literal&&a.startsWith(literal))return a===literal?0:1
 if(b.includes('zhigul')&&a==='zhigulevskoesvetloeryazan')return 0
 if(brand&&a.startsWith(brand))return 1
 return a===b?0:a.startsWith(b)?1:a.includes(b)?2:3
}
