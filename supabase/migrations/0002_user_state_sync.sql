-- =====================================================================
-- MAUV Concursos — sincronização entre dispositivos
-- Guarda uma cópia do estado de estudo de cada pessoa (o mesmo conteúdo
-- que o app salva no navegador) e os pacotes de questões licenciadas que
-- ela importou. Cada pessoa só lê e escreve a própria linha (RLS).
-- As tabelas detalhadas da 0001 continuam disponíveis para relatórios futuros.
-- =====================================================================

create table public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  state_version int not null,
  question_packs jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;
create policy "dono lê estado" on public.user_state for select using (auth.uid() = user_id);
create policy "dono cria estado" on public.user_state for insert with check (auth.uid() = user_id);
create policy "dono altera estado" on public.user_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dono remove estado" on public.user_state for delete using (auth.uid() = user_id);
