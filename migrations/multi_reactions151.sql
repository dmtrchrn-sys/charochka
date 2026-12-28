-- Run together in one migration transaction. Existing reactions are retained.
alter table public.reactions drop constraint reactions_pkey, add primary key(review_id,author,reaction);
alter table public.event_reactions drop constraint event_reactions_pkey, add primary key(event_id,author,reaction);
