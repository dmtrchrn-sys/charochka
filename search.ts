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
export function searchProduct(name:string,fields:(string|null|undefined)[],q:string){
 const word=normalizeQuery(q)
 if(/^ovi$/i.test(fold(word)))return /^ovi(?:\s|$)/i.test(name)||fields.some(x=>x&&fold(x)==='ovi')
 const numbered=fold(word).match(/^([a-z]+)(\d+)(.*)$/)
 if(numbered&&matchesText('baltika',numbered[1])&&numbered[1].length>=6)return fold(name).match(/^baltika(\d+)/)?.[1]===numbered[2]&&fold(name).includes(numbered[3])
 return !word||word.length>=5&&name.split(/[^а-яёa-z0-9]+/i).some(token=>matchesText(token,word))||[name,...fields].some(x=>x&&matchesText(x,word))||Object.entries(alias).some(([en,ru])=>name.toLowerCase().includes(en)&&matchesText(ru,word))
}

function normalizeQuery(q:string){
 return q.trim().toLowerCase().replace(/^пиво\s+/,'').replace(/^балтик[иу]/,'балтика').replace(/^маршан/,'моршан').replace(/^(балтика|baltika)\s*(?:номер|no\.?|n|#|№)\s*(?=\d)/,'$1')
}
export function searchRank(name:string,q:string){
 const a=fold(name),b=fold(normalizeQuery(q))
 return a===b?0:a.startsWith(b)?1:a.includes(b)?2:3
}
