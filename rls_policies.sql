-- Basement Lab · Canonical Supabase Schema & Row Level Security (RLS) Policies
-- Matches basement-db.js & basement-lab-supabase-schema exact tables, columns, and composite PKs:
--   1. public.strength_logs (user_id, id)
--   2. public.cardio_logs (user_id, id)
--   3. public.sauna_logs (user_id, id)
--   4. public.trainer_notes (user_id, id)
--   5. public.custom_catalog (owner_id, id)
--   6. public.user_state (user_id, key)

-- ---------------------------------------------------------------------------
-- 1. strength_logs
-- ---------------------------------------------------------------------------
create table if not exists public.strength_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  date date not null,
  exercise text not null,
  weight numeric not null default 0,
  band_level text,
  reps integer not null default 10,
  rpe numeric not null default 8.0,
  duration_sec integer,
  sec_per_rep numeric,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.strength_logs enable row level security;

drop policy if exists "strength_logs_owner_all" on public.strength_logs;
create policy "strength_logs_owner_all"
  on public.strength_logs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. cardio_logs
-- ---------------------------------------------------------------------------
create table if not exists public.cardio_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  date date not null,
  modality text not null,
  duration numeric not null default 30,
  distance numeric,
  incline numeric not null default 0,
  resistance integer,
  meters integer,
  rpe numeric not null default 7.5,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.cardio_logs enable row level security;

drop policy if exists "cardio_logs_owner_all" on public.cardio_logs;
create policy "cardio_logs_owner_all"
  on public.cardio_logs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. sauna_logs
-- ---------------------------------------------------------------------------
create table if not exists public.sauna_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  date date not null,
  duration integer not null default 20,
  type text not null default 'Traditional Dry Sauna',
  timing text not null default 'Post-Lift',
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.sauna_logs enable row level security;

drop policy if exists "sauna_logs_owner_all" on public.sauna_logs;
create policy "sauna_logs_owner_all"
  on public.sauna_logs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. trainer_notes
-- ---------------------------------------------------------------------------
create table if not exists public.trainer_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  date date not null,
  note_type text not null default 'pre_workout',
  content text not null default '',
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.trainer_notes enable row level security;

drop policy if exists "trainer_notes_owner_all" on public.trainer_notes;
create policy "trainer_notes_owner_all"
  on public.trainer_notes
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. custom_catalog (household-readable when is_shared = true, owner-writable)
-- ---------------------------------------------------------------------------
create table if not exists public.custom_catalog (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  is_shared boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.custom_catalog enable row level security;

drop policy if exists "custom_catalog_authenticated_read" on public.custom_catalog;
create policy "custom_catalog_authenticated_read"
  on public.custom_catalog
  for select
  to authenticated
  using (auth.uid() = owner_id or is_shared = true);

drop policy if exists "custom_catalog_owner_insert" on public.custom_catalog;
create policy "custom_catalog_owner_insert"
  on public.custom_catalog
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "custom_catalog_owner_update" on public.custom_catalog;
create policy "custom_catalog_owner_update"
  on public.custom_catalog
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "custom_catalog_owner_delete" on public.custom_catalog;
create policy "custom_catalog_owner_delete"
  on public.custom_catalog
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- ---------------------------------------------------------------------------
-- 6. user_state (stores coach_context, trainer_directives, ai_correlations)
-- ---------------------------------------------------------------------------
create table if not exists public.user_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_state enable row level security;

drop policy if exists "user_state_owner_all" on public.user_state;
create policy "user_state_owner_all"
  on public.user_state
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
