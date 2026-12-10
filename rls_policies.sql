-- Basement Lab · Supabase Row Level Security (RLS) Policies (8 Live Tables)

-- 1. strength_logs
create table if not exists public.strength_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  exercise text not null,
  weight numeric not null default 0,
  band_level text,
  reps integer not null default 10,
  rpe numeric not null default 8.0,
  duration_sec integer,
  sec_per_rep numeric,
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.strength_logs enable row level security;
drop policy if exists "strength_logs_owner_all" on public.strength_logs;
create policy "strength_logs_owner_all" on public.strength_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. cardio_logs
create table if not exists public.cardio_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  modality text not null,
  duration numeric not null default 30,
  distance numeric,
  incline numeric default 0,
  resistance integer,
  meters integer,
  rpe numeric default 7.5,
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.cardio_logs enable row level security;
drop policy if exists "cardio_logs_owner_all" on public.cardio_logs;
create policy "cardio_logs_owner_all" on public.cardio_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. sauna_logs
create table if not exists public.sauna_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  duration integer not null default 20,
  type text not null default 'Traditional Dry Sauna',
  timing text not null default 'Post-Lift',
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.sauna_logs enable row level security;
drop policy if exists "sauna_logs_owner_all" on public.sauna_logs;
create policy "sauna_logs_owner_all" on public.sauna_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. trainer_notes
create table if not exists public.trainer_notes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  note_type text not null default 'pre_workout',
  content text not null default '',
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.trainer_notes enable row level security;
drop policy if exists "trainer_notes_owner_all" on public.trainer_notes;
create policy "trainer_notes_owner_all" on public.trainer_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. custom_catalog (household shared catalog)
create table if not exists public.custom_catalog (
  id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_shared boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);
alter table public.custom_catalog enable row level security;
drop policy if exists "custom_catalog_read" on public.custom_catalog;
create policy "custom_catalog_read" on public.custom_catalog for select using (auth.uid() = owner_id or is_shared = true);
drop policy if exists "custom_catalog_write" on public.custom_catalog;
create policy "custom_catalog_write" on public.custom_catalog for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- 6. user_state
create table if not exists public.user_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_state enable row level security;
drop policy if exists "user_state_owner_all" on public.user_state;
create policy "user_state_owner_all" on public.user_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. activity_logs (dated incidental sport / life load lane)
create table if not exists public.activity_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  label text not null,
  duration_min integer not null default 30,
  perceived_rpe numeric not null default 7.0,
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.activity_logs enable row level security;
drop policy if exists "activity_logs_owner_all" on public.activity_logs;
create policy "activity_logs_owner_all" on public.activity_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. app_config (household shared configuration, e.g., gemini_api_key)
create table if not exists public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;
drop policy if exists "Authenticated users can read app_config" on public.app_config;
create policy "Authenticated users can read app_config"
  on public.app_config for select
  to authenticated
  using (true);
drop policy if exists "Authenticated users can write app_config" on public.app_config;
create policy "Authenticated users can write app_config"
  on public.app_config for all
  to authenticated
  using (true)
  with check (true);
