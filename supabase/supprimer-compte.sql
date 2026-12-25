-- GoPeak : permet à une personne connectée de supprimer SON compte depuis Paramètres.
-- À coller une seule fois dans Supabase > SQL Editor, puis « Run ». On peut le relancer sans risque.
-- Supprimer le compte efface aussi toutes ses lignes dans public.docs (on delete cascade).
-- Les photos sont effacées juste avant par l'appli, avec l'API de stockage.
create or replace function public.supprimer_mon_compte(confirmer boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  moi uuid := auth.uid();
begin
  if moi is null then
    raise exception 'non connecte' using errcode = '42501';
  end if;
  -- sans confirmation : l'appli vérifie seulement que la fonction existe, rien n'est effacé
  if confirmer is not true then
    return 'pret';
  end if;
  delete from auth.users where id = moi;
  return 'supprime';
end;
$$;

revoke all on function public.supprimer_mon_compte(boolean) from public, anon;
grant execute on function public.supprimer_mon_compte(boolean) to authenticated;
