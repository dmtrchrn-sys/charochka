import type {CatalogBeer,Item} from './club'
import {derive,flavors,labels,type Facts} from './beerCharacteristics'
import {selectScores,type ProfileKind} from './beerDna'
export const norm=(s:string)=>s.toLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()
const words:Record<string,string>={
 ipa:'ипа|ipa',neipa:'неипа|neipa',dipa:'дипа|dipa',lager:'лагер|lager',pilsner:'пил[ь]?с|pils',wheat:'пшенич|вайс|weiss|witbier',stout:'стаут|stout',porter:'портер|porter',sour:'саур|sour|гозе',pale:'светл',dark:'темн',amber:'янтар',unfiltered:'нефильтр',filtered:'фильтр',unpasteurized:'непастер',pasteurized:'пастер',
 citrus:'цитрус|лимон|апельсин|грейпфрут',berry:'ягод|вишн|малин',fruity:'фрукт',tropical:'тропич|манго',caramel:'карамел',coffee_chocolate:'шоколад|кофе',dry:'сух',sweet:'слад',bitter:'горьк|гореч|горчин|горьч',acid:'кисл',malty:'солод',grainy:'зернов|хлеб',hoppy:'хмел',herbal:'травян',creamy:'сливоч',roasted:'жарен|жжен',spicy:'прян',yeasty:'дрожж',light:'легк|некрепк',strong:'крепк',full:'плотн|насыщ',cheap:'недорог|дешев|бюджет',fresh:'новеньк|новое|новый|незнаком'}
const desc:Record<string,string>={...labels,...flavors,sour:'Саур',acid:'Кислое',light:'До 4,5%',strong:'От 7%',full:'Полное тело',cheap:'Сначала дешевле',fresh:'Без моей оценки'}
const countries:Record<string,string>={герман:'Германия',немец:'Германия',чеш:'Чехия',чех:'Чехия',росси:'Россия',русск:'Россия',бельги:'Бельгия',ирланд:'Ирландия',япон:'Япония',китай:'Китай',польш:'Польша',польск:'Польша'}
export type Prices=Record<string,{rub:number,ml:number}>
export function parse(text:string,cat:CatalogBeer[],type:ProfileKind){
 let s=norm(text).replace(/(\d),(\d)/g,'$1.$2')
 const ba=/безалког|б[. -]а(?: |$)|без алкоголя|б\s*\/\s*а|(?:^| )ба(?: |$)|non.?alcohol|нулевк|(?:^| )0(?:\.0)?\s*%/.test(s)
 if(ba)type='nonalcoholic'
 const similar=/похож|аналог|как |вроде /.test(s)
 let reference:CatalogBeer|undefined
 if(similar){
  const hits=cat.filter(b=>!b.dot_parent&&b.beer_type===type).map(b=>({b,key:[b.name,...(b.aliases||[])].map(norm).filter(k=>k.length>=3&&s.includes(k)).sort((a,b)=>b.length-a.length)[0]})).filter(x=>x.key).sort((a,b)=>b.key.length-a.key.length)
  if(!hits.length||hits[1]?.key===hits[0].key)throw Error('Уточни полное название напитка из каталога и выбери его тип.')
  reference=hits[0].b;s=s.replace(hits[0].key,'')
 }
 const price=s.match(/(?:до|дешевле|не дороже|максимум|бюджет)?\s*(\d+(?:\.\d+)?)\s*(?:₽|руб|р(?:\s|$|\.))/) || s.match(/(?:до|дешевле|не дороже)\s*(\d{2,4})(?![\d.%]|\s*%)/)
 const abv=s.match(/(от|до|ниже|выше|не более|не крепче|не выше|не менее|крепче|менее)?\s*(\d+(?:\.\d+)?)\s*%/)
 const less=!!reference&&/менее креп|послабее|полегче|слабее/.test(s)
 if(less&&(reference?.abv==null||reference.abv_ceiling))throw Error('У образца нет точной крепости. Укажи предел в процентах.')
 s=s.replace(/менее креп[а-я]*|не крепче|без алкоголя|крепкост[а-я]*/g,' ')
 const intensity:{axis:string,value:number,label:string}[]=[]
 for(const [axis,word,title] of [['bitterness','гореч|горчин','Горечь'],['sweetness','сладост','Сладость'],['acidity','кислотн|кислин','Кислотность'],['body','тел','Полнота тела']]){
  const regex=new RegExp('(слаб|низк|легк|минимальн|умеренн|средн|выраженн|высок|сильн|плотн)[а-я]* +(?:'+word+')[а-я]*')
  const hit=s.match(regex)
  if(!hit||/без +$/.test(s.slice(0,hit.index)))continue
  const value=/слаб|низк|легк|минимальн/.test(hit[1])?1:/умеренн|средн/.test(hit[1])?2:3
  intensity.push({axis,value,label:title+' · '+['','низкая','средняя','высокая'][value]})
  s=s.replace(hit[0],' ')
 }
 const yes:string[]=[],no:string[]=[],soft:string[]=[]
 const preferred=s.search(/желательно|предпочтительно|в идеале|хорошо бы/)
 const range=s.match(/(?:от *)?(\d+(?:\.\d+)?) *%? *(?:до|[-–]) *(\d+(?:\.\d+)?) *%/)
 if(range&&Number(range[1])>Number(range[2]))throw Error('Минимальная крепость выше максимальной.')

 for(const [id,pattern] of Object.entries({...words,...countriesAsPatterns()})){
  const match=s.match(new RegExp('(?:^|[^а-яa-z])(?:(без|не|кроме|исключи|не хочу|не люблю|минимум|мало) +)?(?:'+pattern+')','i'))
  if(match)(match[1]?no:preferred>=0&&(match.index??0)>=preferred?soft:yes).push(id)
 }
 const tags=[...intensity.map(x=>x.label),...soft.map(k=>"Желательно · "+(desc[k]||countries[k])),...yes.map(k=>desc[k]||countries[k]),...no.map(k=>'Исключить · '+(desc[k]||countries[k]))]
 if(reference)tags.push('Как '+reference.name)
 if(less)tags.push('Слабее образца')
 if(price)tags.push('До '+price[1]+' ₽')
 if(range)tags.push(range[0]);else if(abv)tags.push(abv[0].trim())
 if(!tags.length&&!ba&&!/удиви|на мой вкус|любое|что угодно/.test(s))throw Error('Не понял запрос. Укажи стиль, вкус, крепость или цену.')
 return {intensity,yes,no,soft,range,type,price:price?Number(price[1]):null,abv,less,reference,tags:[type==='alcoholic'?'Пиво':'Б/А',...tags]}
}
function countriesAsPatterns(){return Object.fromEntries(Object.keys(countries).map(k=>[k,k]))}
export function navigate(q:ReturnType<typeof parse>,cat:CatalogBeer[],items:Item[],user:string,facts:Record<string,Facts>,votes:Map<string,boolean>,prices:Prices,estimate=false){
 const {scores}=selectScores(items,cat,user,q.type)
 const products=cat.filter(b=>b.beer_type===q.type&&!b.dot_parent).map(b=>{
  const d=derive(b.style||'',b.name),f=facts[b.id]||{},family=f.style_family||d.style_family
  const attrs=[family,f.style_subtype||d.style_subtype,f.color||d.color,f.filtration||d.filtration,f.pasteurization||d.pasteurization,...(f.flavor_tags||[]).map(k=>k==='sour'?'acid':k)].filter(Boolean) as string[]
  const style=norm(b.style||'')
  for(const [id,re] of Object.entries({stout:/стаут|stout/,porter:/портер|porter/,lager:/лагер|lager/,ipa:/\b(?:ne|d)?ipa\b|ипа/,wheat:/пшенич/,sour:/sour|саур/}))if(re.test(style))attrs.push(id)
  const axes=f.sensory||{}
  for(const [k,v] of Object.entries({bitter:axes.bitterness,sweet:axes.sweetness,acid:axes.acidity,full:axes.body}))if(v===3)attrs.push(k)
  if(b.abv!=null&&b.abv<=4.5)attrs.push('light')
  if(b.abv!=null&&!b.abv_ceiling&&b.abv>=7)attrs.push('strong')
  return {b,attrs:[...new Set(attrs)],axes}
 })
 const ref=products.find(x=>x.b.id===q.reference?.id)
 const prefs=new Map<string,number[]>(),club=new Map<string,Map<string,Item>>()
 for(const {b,attrs} of products){
  const score=scores.get(b.id)?.rating,v= votes.get(b.id)
  if(score==null&&v==null)continue
  for(const k of attrs)prefs.set(k,[...(prefs.get(k)||[]),score??(v?9:2)])
 }
 for(const x of items)if(x.beer_id&&x.author!==user&&x.rating!=null&&['review','rating'].includes(x.kind)){
  const m=club.get(x.beer_id)||new Map<string,Item>(),old=m.get(x.author)
  if(!old||Date.parse(x.score_changed_at||x.created_at)>Date.parse(old.score_changed_at||old.created_at))m.set(x.author,x)
  club.set(x.beer_id,m)
 }
 const rows=[]
 for(const {b,attrs,axes} of products){
  if(q.intensity.some(x=>axes[x.axis]!==x.value))continue
  const price=prices[b.id],a=b.abv
  if(b.id===ref?.b.id||votes.get(b.id)===false||q.price!=null&&(!price||price.rub>q.price))continue
  if(q.less&&(a==null||a>=ref!.b.abv!))continue
  if(q.range){if(a==null||b.abv_ceiling||a<Number(q.range[1])||a>Number(q.range[2]))continue}else if(q.abv){
   const op=q.abv[1]||'',n=Number(q.abv[2])
   if(a==null||!(['до','не более','не крепче','не выше'].includes(op)?a<=n:['ниже','менее'].includes(op)?a<n:!b.abv_ceiling&&(['от','не менее'].includes(op)?a>=n:['выше','крепче'].includes(op)?a>n:a===n)))continue
  }
  const has=(k:string)=>countries[k]?b.country===countries[k]:k==='fresh'?!scores.has(b.id):k==='cheap'?!!price:attrs.includes(k)
  const hint=norm(b.name+' '+(b.style||''))
  const hints:Record<string,RegExp>={berry:/ягод|малин|вишн|cherry|berry|raspberry|клубник/,fruity:/фрукт|fruit|персик|абрикос|манго/,citrus:/цитрус|грейпфрут|апельсин|лимон|citrus|orange|grapefruit|lemon/,tropical:/манго|mango|тропич|tropical|ананас/,coffee_chocolate:/кофе|шоколад|coffee|chocolate|какао|cacao/,acid:/кисл|саур|sour|гозе|gose/,caramel:/карамел|caramel/,dry:/сухое|dry cider/,sweet:/сладкое|sweet stout/,bitter:/горькое|bitter/,hoppy:/хмелев|hoppy/}
  const likely=(k:string)=>!!hints[k]?.test(hint)
  const inferred=q.yes.filter(k=>!has(k))
  const mild=estimate&&q.no.includes('bitter')&&axes.bitterness==null&&!has('bitter')&&!has('ipa')&&/хеллес|helles|вайсбир|weissbier|hefeweizen|витбир|witbier/.test(hint)
  if(inferred.some(k=>!estimate||!likely(k))||q.no.some(k=>has(k)||likely(k)||(k==='bitter'&&mild?false:['bitter','sweet','acid'].includes(k)&&axes[({bitter:'bitterness',sweet:'sweetness',acid:'acidity'} as Record<string,string>)[k]]!==1)))continue
  const common=ref?attrs.filter(k=>ref.attrs.includes(k)&&!['light','strong','filtered','pasteurized'].includes(k)):[]
  if(ref&&!common.length)continue
  const sharedAxes=ref?['bitterness','sweetness','acidity','body'].filter(k=>axes[k]!=null&&ref.axes[k]!=null):[]
  const axisFit=sharedAxes.reduce((sum,k)=>sum+({0:4,1:0,2:-4} as Record<number,number>)[Math.abs(axes[k]-ref!.axes[k])],0)
  const personal=attrs.flatMap(k=>prefs.get(k)||[]),others=[...(club.get(b.id)?.values()||[])].map(x=>x.rating!)
  const avg=(xs:number[])=>(xs.reduce((a,b)=>a+b,0)+15)/(xs.length+3)
  const matched=q.soft.filter(has)
  const own=scores.get(b.id)?.rating
  const similarity=common.reduce((n,k)=>n+(k in flavors?5:['pale','amber','dark','unfiltered','unpasteurized'].includes(k)?1:4),0)
  const proximity=ref&&a!=null&&ref.b.abv!=null&&!b.abv_ceiling&&!ref.b.abv_ceiling?Math.max(0,2-Math.abs(ref.b.abv-a)):0
  const score=-(inferred.length+Number(mild))*500+matched.length*100+similarity*4+axisFit+proximity+avg(personal)*2+avg(others)+(votes.get(b.id)?3:0)+(own==null?1:own-6)
  const why=[...matched,...common,...q.yes].map(k=>desc[k]||countries[k]).filter(Boolean)
  why.unshift(...q.intensity.map(x=>x.label))
  if(sharedAxes.length&&axisFit>0)why.push('Близкий вкусовой профиль')
  if(q.no.includes('bitter')&&!mild)why.push('Низкая горечь')
  if(votes.get(b.id))why.push('Твой лайк')
  if(avg(personal)>6)why.push('Похоже на твои фавориты')
  if(others.length)why.push('Клуб '+(others.reduce((a,b)=>a+b,0)/others.length).toFixed(1)+'/10')
  rows.push({b,price,score,approx:mild||!!inferred.length,missing:q.soft.filter(k=>!has(k)).map(k=>desc[k]||countries[k]),why:[...new Set(why)].slice(0,4)})
 }
 return rows.sort((a,b)=>Number(a.approx)-Number(b.approx)||a.missing.length-b.missing.length||(q.yes.includes('cheap')?a.price.rub-b.price.rub:0)||b.score-a.score||a.b.name.localeCompare(b.b.name,'ru'))
}
