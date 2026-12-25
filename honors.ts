// Stable IDs make favourite awards portable across devices and future releases.
export type HonorMetric='reviews'|'long_reviews'|'photos'|'styles'|'rated_beers'|'comments'|'countries'|'checkins'|'litres'|'catalog'|'long_500'|'long_2000'|'sours';
export type Honor={id:string,name:string,category:'serious'|'fun',icon:string,metric:HonorMetric,target:number,description:string};
const families:ReadonlyArray<{metric:HonorMetric,serious:string,fun:string,icon:string,unit:string,step:number}>=[
 {metric:'reviews',serious:'Летописец клуба',fun:'Перо в пене',icon:'✍️',unit:'обзоров',step:1},
 {metric:'long_reviews',serious:'Мастер подробностей',fun:'Душнила с блокнотом',icon:'📜',unit:'обзоров от 300 символов',step:1},
 {metric:'photos',serious:'Пивной фотограф',fun:'Папарацци бокала',icon:'📷',unit:'обзоров с фото',step:1},
 {metric:'styles',serious:'Знаток стилей',fun:'Стили на разлив',icon:'🧭',unit:'разных оценённых стилей',step:1},
 {metric:'rated_beers',serious:'Исследователь сортов',fun:'Скитлс с посыпкой',icon:'🎨',unit:'разных оценённых сортов',step:2},
 {metric:'comments',serious:'Участник обсуждений',fun:'Душа дискуссии',icon:'💬',unit:'комментариев',step:2},
 {metric:'countries',serious:'Знаток стран',fun:'Паспорт в пене',icon:'🌍',unit:'разных стран в обзорах',step:1},
 {metric:'checkins',serious:'Личный журнал',fun:'Раунд за раундом',icon:'🍺',unit:'отметок дегустации',step:2},
 {metric:'litres',serious:'Учёт объёма',fun:'Мерный бокал',icon:'🫗',unit:'литров с указанным объёмом',step:1},
 {metric:'catalog',serious:'Хранитель каталога',fun:'Карточный король',icon:'🗂️',unit:'добавленных карточек каталога',step:1}
];
const series:Honor[]=families.flatMap(f=>Array.from({length:25},(_,i)=>[0,1].map(j=>{const category:Honor['category']=j?'fun':'serious',target=((i*2)+1+j)*f.step;return {id:`${f.metric}-${category}-${i+1}`,name:`${j?f.fun:f.serious} · ${i+1}`,category,icon:f.icon,metric:f.metric,target,description:`${f.unit}: ${target}`}})).flat());
const original:Honor[]=[
 {id:'first-review',name:'Проба пера',category:'serious',icon:'🪶',metric:'reviews',target:1,description:'Первый обзор'},
 {id:'correspondent',name:'Пивной корреспондент',category:'serious',icon:'📰',metric:'reviews',target:10,description:'10 обзоров'},
 {id:'reviewer',name:'Пивной обозреватель',category:'serious',icon:'📝',metric:'reviews',target:25,description:'25 обзоров'},
 {id:'editor',name:'Главный редактор',category:'serious',icon:'📚',metric:'reviews',target:50,description:'50 обзоров'},
 {id:'chronicler',name:'Летописец Чарочки',category:'serious',icon:'📖',metric:'reviews',target:100,description:'100 обзоров'},
 {id:'style-explorer',name:'Исследователь стилей',category:'serious',icon:'🧭',metric:'styles',target:5,description:'Оценить 5 разных стилей'},
 {id:'beer-science',name:'Кандидат пивных наук',category:'serious',icon:'🎓',metric:'styles',target:10,description:'Оценить 10 разных стилей'},
 {id:'pedant',name:'Душнила',category:'fun',icon:'🔎',metric:'long_500',target:10,description:'10 обзоров длиннее 500 символов'},
 {id:'tolstoy',name:'Лев Толстой',category:'fun',icon:'📜',metric:'long_2000',target:1,description:'Обзор длиннее 2000 символов'},
 {id:'sour-skittles',name:'Скитлс с посыпкой',category:'fun',icon:'🌈',metric:'sours',target:10,description:'10 разных оценённых сауров'}
];
// Replace ten series entries so the original awards remain in the 500-item collection.
let removedSerious=0,removedFun=0;
export const honors:Honor[]=[...original,...series.filter(x=>x.category==='serious'?(removedSerious++>=7):(removedFun++>=3))];

