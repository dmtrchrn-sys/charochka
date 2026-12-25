const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),catalog=JSON.parse(fs.readFileSync(path.join(root,'catalog/achievements.public.json'),'utf8'));
const migrations=['achievement_wall.sql','achievement_review_catalog.sql','achievement_profile.sql','achievement_median.sql','achievement_rating_relations.sql','achievement_discussions.sql','achievement_consumption.sql'];
const ids=new Set(migrations.flatMap(file=>[...fs.readFileSync(path.join(root,'migrations',file),'utf8').matchAll(/\('((?:ach_)[a-z0-9_]+)'\s*,\s*'/g)].map(x=>x[1])));
if(ids.size!==44)throw Error('Expected exactly 44 previously verified definitions');
const items=catalog.items.filter(x=>ids.has(x.id));if(items.length!==44)throw Error('Verified definition missing from catalog');
const six=[
 ['ach_expect_above','Выше ожиданий','Опубликовать обзор с отметкой «Выше ожиданий»','Обзоры','serious','badge_expect_above'],
 ['ach_expect_below','Вот это поворот','Опубликовать обзор с отметкой «Ниже ожиданий»','Обзоры','humorous','badge_expect_below'],
 ['ach_review_details','Пивной паспорт','Указать в обзоре страну, пивоварню и стиль','Обзоры','serious','badge_review_details'],
 ['ach_rating_ten','Жидкое золото','Поставить оценку 10 из 10','Оценки','humorous','badge_rating_ten'],
 ['ach_catalog_first','Первопроходец каталога','Добавить карточку напитка в каталог','Каталог','serious','badge_catalog_first'],
 ['ach_checkin_first','Первая чарочка','Добавить первую отметку о дегустации','Учёт','humorous','badge_checkin_first']
].map(([id,name,description,category,tone,icon_key])=>({id,name,description,category,tone,icon_key,progress:'binary',secret:false,enabled:false}));
const result={catalog_version:3,secret_slots:0,items:[...items,...six]};
if(result.items.length!==50||result.items.filter(x=>x.tone==='serious').length!==25||result.items.filter(x=>x.tone==='humorous').length!==25)throw Error('Release catalog does not contain 25 serious and 25 humorous awards');
fs.writeFileSync(path.join(root,'catalog/release50.public.json'),JSON.stringify(result,null,2)+'\n','utf8');
console.log('Prepared 50 public awards: 25 serious and 25 humorous');

