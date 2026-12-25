-- Um registro por treino, sessão ou exercício. O conteúdo é do app; o banco cuida de dono, versão e ordem.
create table public.registros (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('treino', 'sessao', 'exercicio')),
  id text not null check (length(id) between 1 and 100),
  dados jsonb not null check (pg_column_size(dados) < 200000),
  atualizado_em bigint not null,
  excluido boolean not null default false,
  servidor_em timestamptz not null default clock_timestamp(),
  primary key (usuario_id, tipo, id)
);

create index registros_por_chegada on public.registros (usuario_id, servidor_em, tipo, id);

alter table public.registros enable row level security;

create policy "le os proprios" on public.registros
  for select to authenticated using ((select auth.uid()) = usuario_id);
create policy "cria os proprios" on public.registros
  for insert to authenticated with check ((select auth.uid()) = usuario_id);
create policy "muda os proprios" on public.registros
  for update to authenticated
  using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);

revoke all on public.registros from anon, authenticated;
grant select, insert, update on public.registros to authenticated;

-- Grava um lote. Uma versão mais antiga nunca substitui uma mais nova.
create function public.salvar_registros(itens jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.registros as r (usuario_id, tipo, id, dados, atualizado_em, excluido)
  select (select auth.uid()), i.tipo, i.id, i.dados, i.atualizado_em, i.excluido
  from jsonb_to_recordset(itens) as i (tipo text, id text, dados jsonb, atualizado_em bigint, excluido boolean)
  on conflict (usuario_id, tipo, id) do update
    set dados = excluded.dados,
        atualizado_em = excluded.atualizado_em,
        excluido = excluded.excluido,
        servidor_em = clock_timestamp()
    where excluded.atualizado_em > r.atualizado_em;
$$;

revoke all on function public.salvar_registros (jsonb) from public, anon;
grant execute on function public.salvar_registros (jsonb) to authenticated;
