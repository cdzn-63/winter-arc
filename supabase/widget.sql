-- Widget iPhone : renvoie le résumé du jour (et rien d'autre) à qui présente la clé secrète du widget.
create index if not exists docs_cle_widget on public.docs ((data->>'k')) where path = 'data/users/me/widgetkey';
create or replace function public.widget_gopeak(k text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select w.data
  from public.docs c join public.docs w on w.user_id = c.user_id and w.path = 'data/users/me/widget'
  where c.path = 'data/users/me/widgetkey' and length($1) = 48 and c.data->>'k' = $1
  limit 1
$$;
revoke all on function public.widget_gopeak(text) from public;
grant execute on function public.widget_gopeak(text) to anon, authenticated;
