-- =====================================================================
-- MAUV Concursos — esquema inicial (PREPARADO, ainda não conectado ao app)
-- Espelha os tipos de src/domain/types.ts. Toda tabela de usuário usa
-- Row Level Security: cada pessoa só lê e escreve os próprios dados.
-- =====================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  avatar_color text not null default '#A982A8',
  goal text not null check (goal in ('primeira-aprovacao','mudar-carreira','estabilidade','promocao')),
  areas text[] not null default '{}',
  notifications jsonb not null default '{"dailyReminder":true,"reviewAlerts":true,"weeklyReport":true,"achievements":true}',
  created_at timestamptz not null default now()
);

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  organization text not null,
  board text not null,
  board_style text check (board_style in ('cebraspe','fgv','fcc','vunesp')),
  exam_date date,
  salary numeric(10,2),
  education text not null check (education in ('fundamental','medio','superior')),
  status text not null,
  favorite boolean not null default true,
  subjects jsonb not null default '[]', -- [{subjectId, weight, topicIds[]}]
  notes text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.plan_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minutes_per_day int not null check (minutes_per_day between 15 and 720),
  weekdays smallint[] not null,
  contest_ids uuid[] not null default '{}',
  priority_subject_ids text[] not null default '{}',
  knowledge jsonb not null default '{}',
  block_minutes int not null default 45,
  updated_at timestamptz not null default now()
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  subject_id text not null,
  topic_id text not null,
  type text not null check (type in ('teoria','questoes','revisao')),
  minutes int not null,
  status text not null check (status in ('planejada','concluida','perdida')),
  "order" int not null default 0,
  rescheduled_from uuid references public.study_sessions (id) on delete set null
);
create index on public.study_sessions (user_id, date);

create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  subject_id text not null,
  topic_id text not null,
  selected_id text not null,
  correct boolean not null,
  source text not null check (source in ('banco','simulado','batalha','chefe','diagnostico')),
  at timestamptz not null default now()
);
create index on public.question_attempts (user_id, at);

create table public.study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id text not null,
  topic_id text,
  minutes int not null check (minutes > 0),
  session_id uuid references public.study_sessions (id) on delete set null,
  at timestamptz not null default now()
);

create table public.card_states (
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id text not null,
  state jsonb not null, -- intervalo, facilidade, próxima revisão (SM-2 simplificado)
  primary key (user_id, card_id)
);

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('simulado','batalha','chefe','diagnostico')),
  template_id text not null,
  title text not null,
  question_ids text[] not null,
  answers jsonb not null,
  flagged text[] not null default '{}',
  correct int not null,
  duration_limit_sec int,
  time_used_sec int not null,
  started_at timestamptz not null,
  finished_at timestamptz not null
);

-- Livro-razão de XP: a chave única garante idempotência (o mesmo evento nunca pontua duas vezes).
create table public.xp_ledger (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  rule text not null,
  amount int not null check (amount >= 0),
  label text not null,
  at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.missions (
  user_id uuid not null references auth.users (id) on delete cascade,
  period_key text not null, -- "d:2026-12-04" ou "w:2026-11-30"
  missions jsonb not null,
  primary key (user_id, period_key)
);

-- Row Level Security -----------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['contests','plan_settings','study_sessions','question_attempts','study_logs','card_states','exam_attempts','xp_ledger','achievements','missions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono lê" on public.%I for select using (auth.uid() = user_id)', t);
    execute format('create policy "dono insere" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "dono altera" on public.%I for update using (auth.uid() = user_id)', t);
    execute format('create policy "dono remove" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "dono lê perfil" on public.profiles for select using (auth.uid() = id);
create policy "dono cria perfil" on public.profiles for insert with check (auth.uid() = id);
create policy "dono altera perfil" on public.profiles for update using (auth.uid() = id);

-- Observação: no xp_ledger, o ideal em produção é conceder XP por uma função
-- no servidor (security definer) para que o cliente não possa inventar pontos.
