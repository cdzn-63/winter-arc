-- GoPeck : limite d'analyses par IA, par personne et par jour (5 photos, 20 textes).
-- À coller une seule fois dans Supabase > SQL Editor, puis « Run ». On peut le relancer sans risque.
-- Pour changer la limite plus tard : modifier les nombres 5 et 20 plus bas, puis relancer.
create table if not exists public.ia_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  jour date not null,
  photos int not null default 0,
  textes int not null default 0,
  primary key (user_id, jour)
);
-- personne ne peut lire ni modifier ce compteur depuis le site : seul le relais de l'IA y touche
alter table public.ia_usage enable row level security;
revoke all on table public.ia_usage from public, anon, authenticated;

-- réserve une analyse : renvoie ce qu'il reste aujourd'hui, ou -1 si la limite est atteinte
create or replace function public.ia_prendre(qui uuid, photo boolean)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_photos constant int := 5;
  max_textes constant int := 20;
  auj date := (now() at time zone 'Europe/Paris')::date;
  n int;
begin
  delete from public.ia_usage where user_id = qui and jour < auj - 7;
  insert into public.ia_usage (user_id, jour) values (qui, auj) on conflict do nothing;
  if photo then
    update public.ia_usage set photos = photos + 1 where user_id = qui and jour = auj and photos < max_photos returning max_photos - photos into n;
  else
    update public.ia_usage set textes = textes + 1 where user_id = qui and jour = auj and textes < max_textes returning max_textes - textes into n;
  end if;
  return coalesce(n, -1);
end;
$$;

-- rend l'analyse quand l'IA n'a pas répondu
create or replace function public.ia_rendre(qui uuid, photo boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ia_usage
  set photos = greatest(0, photos - (case when photo then 1 else 0 end)),
      textes = greatest(0, textes - (case when photo then 0 else 1 end))
  where user_id = qui and jour = (now() at time zone 'Europe/Paris')::date;
$$;

revoke all on function public.ia_prendre(uuid, boolean) from public, anon, authenticated;
revoke all on function public.ia_rendre(uuid, boolean) from public, anon, authenticated;
grant execute on function public.ia_prendre(uuid, boolean) to service_role;
grant execute on function public.ia_rendre(uuid, boolean) to service_role;
