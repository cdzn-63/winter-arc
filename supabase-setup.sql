-- Winter Arc : une ligne par document de chaque utilisateur
create table if not exists public.docs (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  path text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);
alter table public.docs enable row level security;
create policy "lire ses docs" on public.docs for select using (auth.uid() = user_id);
create policy "creer ses docs" on public.docs for insert with check (auth.uid() = user_id);
create policy "modifier ses docs" on public.docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "supprimer ses docs" on public.docs for delete using (auth.uid() = user_id);

-- Photos : dossier privé par utilisateur
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
create policy "lire ses photos" on storage.objects for select using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "ajouter ses photos" on storage.objects for insert with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "modifier ses photos" on storage.objects for update using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "supprimer ses photos" on storage.objects for delete using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
