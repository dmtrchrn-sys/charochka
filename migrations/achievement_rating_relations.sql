-- Candidate migration. Requires achievement_wall.sql. Compares the new
-- participant's score with each other participant's latest prior score.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_019','На одной волне','Совпасть в оценке сорта с другим участником','Оценки','serious','badge_019',true),
 ('ach_020','На вкус и цвет','Разойтись в оценке одного сорта минимум на 6 баллов','Оценки','humorous','badge_020',true);
create function club_private.award_rating_relations() returns trigger
 language plpgsql security definer set search_path='' as $$
declare found_equal boolean; found_gap boolean;
begin
 if new.beer is null or new.rating is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select coalesce(bool_or(other.rating=new.rating),false),coalesce(bool_or(abs(other.rating-new.rating)>=6),false)
 into found_equal,found_gap
 from (
  select distinct on (x.author) x.rating
  from (
   select r.id,r.author,r.rating,r.created_at from public.reviews r
    where r.author<>new.author and r.created_at<new.created_at and r.rating is not null
     and r.beer_type is not distinct from new.beer_type
     and lower(regexp_replace(btrim(r.beer),'\s+',' ','g'))=lower(regexp_replace(btrim(new.beer),'\s+',' ','g'))
   union all
   select e.id,e.author,e.rating,e.created_at from public.club_events e
    where e.kind='rating' and e.author<>new.author and e.created_at<new.created_at and e.rating is not null
     and e.beer_type is not distinct from new.beer_type
     and lower(regexp_replace(btrim(e.beer),'\s+',' ','g'))=lower(regexp_replace(btrim(new.beer),'\s+',' ','g'))
  ) x order by x.author,x.created_at desc,x.id desc
 ) other;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('source',tg_table_name,'record_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
  and ((d.id='ach_019' and found_equal) or (d.id='ach_020' and found_gap))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_rating_relations() from public,anon,authenticated;
create trigger reviews_award_rating_relations after insert on public.reviews
 for each row execute function club_private.award_rating_relations();
create trigger events_award_rating_relations after insert on public.club_events
 for each row when (new.kind='rating') execute function club_private.award_rating_relations();
commit;

