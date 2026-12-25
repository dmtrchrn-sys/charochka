-- Candidate only. Requires event_discussions.sql and favorite_honors.sql first.
-- Apply after integration and security checks; no Telegram import.
begin;
create table club_private.achievement_definitions (
 id text primary key,
 name text not null,
 description text not null,
 category text not null,
 tone text not null check (tone in ('serious','humorous')),
 icon_key text not null,
 secret boolean not null default false,
 enabled boolean not null default false,
 rule_version integer not null default 1 check (rule_version>0),
 catalog_version integer not null default 1,
 effective_at timestamptz not null default now(),
 retired_at timestamptz
);
revoke all on club_private.achievement_definitions from public,anon,authenticated;
create table public.user_achievements (
 user_id uuid not null references public.members(id) on delete cascade,
 achievement_id text not null references club_private.achievement_definitions(id),
 earned_at timestamptz not null default now(),
 seen_at timestamptz,
 rule_version integer not null,
 evidence jsonb not null default '{}'::jsonb,
 primary key (user_id,achievement_id)
);
alter table public.user_achievements enable row level security;
revoke all on public.user_achievements from public,anon,authenticated;

-- Eleven non-secret candidate rules. Remaining definitions stay unimported and
-- disabled until their source and behaviour have been independently verified.
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key) values
 ('ach_001','Проба пера','Опубликовать первый обзор','Обзоры','serious','badge_001'),
 ('ach_002','Душнила','Опубликовать обзор длиннее 500 символов','Обзоры','humorous','badge_002'),
 ('ach_017','Первая оценка','Поставить первую оценку','Оценки','serious','badge_017'),
 ('ach_018','В раковину','Зафиксировать оценку 0','Оценки','humorous','badge_018'),
 ('ach_024','Половинка','Поставить дробную оценку с половиной балла','Оценки','humorous','badge_024'),
 ('ach_025','Первый отклик','Получить реакцию «Согласен»','Общение','serious','badge_025'),
 ('ach_026','Стендап на разлив','Получить реакцию «Угар»','Общение','humorous','badge_026'),
 ('ach_027','Признание клуба','Получить реакцию «Разъёб»','Общение','serious','badge_027'),
 ('ach_028','Клоун прибыл','Получить реакцию «Клоун»','Общение','humorous','badge_028'),
 ('ach_029','Право на мнение','Получить реакцию «Не согласен»','Общение','serious','badge_029'),
 ('ach_030','Провал года','Получить реакцию «Провал»','Общение','humorous','badge_030');
-- Conditions are exercised by tests/achievement_wall.cjs before deployment.
update club_private.achievement_definitions set enabled=true where id in ('ach_001','ach_002','ach_017','ach_018','ach_024','ach_025','ach_026','ach_027','ach_028','ach_029','ach_030');

create function club_private.award_review_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('review_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
   and (d.id='ach_001' or (d.id='ach_002' and char_length(new.note)>500))
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_review_achievements() from public,anon,authenticated;
create trigger reviews_award_achievements after insert on public.reviews
 for each row execute function club_private.award_review_achievements();

create function club_private.award_rating_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('source',tg_table_name,'record_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
   and (d.id='ach_017' or (d.id='ach_018' and new.rating=0) or (d.id='ach_024' and mod(new.rating,1)=0.5))
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_rating_achievements() from public,anon,authenticated;
create trigger reviews_award_rating_achievements after insert on public.reviews
 for each row execute function club_private.award_rating_achievements();
create trigger events_award_rating_achievements after insert on public.club_events
 for each row when (new.kind='rating') execute function club_private.award_rating_achievements();

create function club_private.award_reaction_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
declare recipient uuid; award_id text;
begin
 if tg_table_name='reactions' then
  select r.author into recipient from public.reviews r where r.id=new.review_id;
 else
  select e.author into recipient from public.club_events e where e.id=new.event_id;
 end if;
 if recipient is null or recipient=new.author then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
 award_id:=case new.reaction when 'согласен' then 'ach_025' when 'угар' then 'ach_026' when 'разъеб' then 'ach_027' when 'клоун' then 'ach_028' when 'не согласен' then 'ach_029' when 'провал' then 'ach_030' end;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select recipient,d.id,now(),d.rule_version,jsonb_build_object('source',tg_table_name,'reactor',new.author)
 from club_private.achievement_definitions d where d.id=award_id and d.enabled and d.retired_at is null and d.effective_at<=now()
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_reaction_achievements() from public,anon,authenticated;
create trigger reactions_award_achievements after insert or update of reaction on public.reactions
 for each row execute function club_private.award_reaction_achievements();
create trigger event_reactions_award_achievements after insert or update of reaction on public.event_reactions
 for each row execute function club_private.award_reaction_achievements();

create function public.honor_wall(p_user uuid)
 returns table(achievement_id text,name text,description text,category text,tone text,icon_key text,secret boolean,enabled boolean,earned_at timestamptz,seen_at timestamptz)
 language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 return query
 select d.id,d.name,d.description,d.category,d.tone,d.icon_key,d.secret,(d.enabled and d.retired_at is null),a.earned_at,
        case when p_user=auth.uid() then a.seen_at else null::timestamptz end
 from club_private.achievement_definitions d
 left join public.user_achievements a on a.achievement_id=d.id and a.user_id=p_user
 where (d.enabled and d.retired_at is null and not d.secret) or a.user_id is not null;
end $$;
revoke all on function public.honor_wall(uuid) from public,anon;
grant execute on function public.honor_wall(uuid) to authenticated;

create function public.mark_achievements_seen(p_ids text[]) returns integer
 language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
 if auth.uid() is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 if p_ids is null or cardinality(p_ids)>250 then raise exception 'Invalid achievement IDs' using errcode='22023'; end if;
 update public.user_achievements a set seen_at=now()
 where a.user_id=auth.uid() and a.achievement_id=any(p_ids) and a.seen_at is null;
 get diagnostics changed=row_count;
 return changed;
end $$;
revoke all on function public.mark_achievements_seen(text[]) from public,anon;
grant execute on function public.mark_achievements_seen(text[]) to authenticated;

-- Requires favorite_honors.sql; clients cannot pin unearned IDs directly.
drop policy favorite_honors_insert on public.favorite_honors;
drop policy favorite_honors_update on public.favorite_honors;
drop policy favorite_honors_delete on public.favorite_honors;
revoke insert,update,delete on public.favorite_honors from authenticated;
create function public.set_favorite_honor(p_slot smallint,p_achievement_id text) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 if p_slot is null or p_slot<1 or p_slot>3 then raise exception 'Invalid slot' using errcode='22023'; end if;
 if p_achievement_id is null then
  delete from public.favorite_honors f where f.owner=auth.uid() and f.slot=p_slot;
 else
  if not exists(select 1 from public.user_achievements a where a.user_id=auth.uid() and a.achievement_id=p_achievement_id) then
   raise exception 'Achievement not earned' using errcode='42501';
  end if;
  insert into public.favorite_honors(owner,slot,honor_id) values (auth.uid(),p_slot,p_achievement_id)
  on conflict(owner,slot) do update set honor_id=excluded.honor_id;
 end if;
end $$;
revoke all on function public.set_favorite_honor(smallint,text) from public,anon;
grant execute on function public.set_favorite_honor(smallint,text) to authenticated;
commit;

