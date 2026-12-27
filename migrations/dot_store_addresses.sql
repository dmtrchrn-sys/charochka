alter table club_private.dot_prices add column if not exists shop text;
alter table club_private.dot_prices drop constraint dot_prices_pkey;
create unique index dot_prices_point_day on club_private.dot_prices(product,source,region,ml,package,terms,observed,(coalesce(shop,'')));
