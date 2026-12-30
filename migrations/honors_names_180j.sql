-- Names only. Earned dates, pins and progress use stable achievement IDs.
begin;
update club_private.achievement_definitions as d
set name=v.name
from (values
 ('ach_expect_below','Я видел некоторое дерьмо'),
 ('ach_meter10','Нулевой пациент'),
 ('ach_105','Английский акцент'),
 ('ach_102','Пан Пеныч'),
 ('ach_030','Говночист'),
 ('ach_reply','Байт на комменты'),
 ('ach_032','Пожарник'),
 ('ach_025','Солидарность')
) as v(id,name)
where d.id=v.id and d.name is distinct from v.name;
commit;
