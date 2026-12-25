-- Planos de treino: mais um tipo de registro, com as mesmas regras de dono e de versão.
alter table public.registros drop constraint registros_tipo_check;
alter table public.registros add constraint registros_tipo_check
  check (tipo in ('plano', 'treino', 'sessao', 'exercicio'));

-- Fotos dos exercícios: pasta fechada, com uma subpasta por conta. Uma foto nunca é regravada, por isso não há regra de update.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg']);

create policy "le as proprias fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "envia as proprias fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "apaga as proprias fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
