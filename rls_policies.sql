-- Basement Lab · Canonical Supabase Schema & Row Level Security (app build v27)
-- The only SQL file for this app. See SUPABASE_SCHEMA.md for how the app uses each table.
--
-- Running this on an existing project:
--   * Existing tables, columns and rows are not changed ("if not exists" skips them).
--   * Policies named below are replaced. Policies with other names stay in force, and
--     Postgres allows access if ANY policy passes, so review them with the query at the end.
--
-- Log columns match the live exports of 2026-12 (created_at, no updated_at).
-- activity_logs and app_config had no export, so their columns come from basement-db.js.

begin;

-- ---------------------------------------------------------------- Tables

create table if not exists public.strength_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  exercise text not null,
  weight numeric,
  band_level text,
  reps integer,
  rpe numeric,
  duration_sec integer,
  sec_per_rep numeric,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.cardio_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  modality text not null,
  duration numeric,
  distance numeric,
  incline numeric,
  resistance integer,
  meters integer,
  rpe numeric,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.sauna_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  duration integer,
  type text,
  timing text,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.trainer_notes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  note_type text,
  content text,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.activity_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  label text not null,
  duration_min integer,
  perceived_rpe numeric,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.custom_catalog (
  id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_shared boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create table if not exists public.user_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table if not exists public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Row Level Security

alter table public.strength_logs  enable row level security;
alter table public.cardio_logs    enable row level security;
alter table public.sauna_logs     enable row level security;
alter table public.trainer_notes  enable row level security;
alter table public.activity_logs  enable row level security;
alter table public.custom_catalog enable row level security;
alter table public.user_state     enable row level security;
alter table public.app_config     enable row level security;

-- Owner-only tables: each signed-in user sees and changes only their own rows.

drop policy if exists "strength_logs_owner_all" on public.strength_logs;
create policy "strength_logs_owner_all" on public.strength_logs
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cardio_logs_owner_all" on public.cardio_logs;
create policy "cardio_logs_owner_all" on public.cardio_logs
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sauna_logs_owner_all" on public.sauna_logs;
create policy "sauna_logs_owner_all" on public.sauna_logs
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "trainer_notes_owner_all" on public.trainer_notes;
create policy "trainer_notes_owner_all" on public.trainer_notes
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "activity_logs_owner_all" on public.activity_logs;
create policy "activity_logs_owner_all" on public.activity_logs
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_state_owner_all" on public.user_state;
create policy "user_state_owner_all" on public.user_state
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- custom_catalog: signed-in users read shared exercises; only the owner writes.
-- The first two drops remove an older version whose read rule also applied to signed-out visitors.

drop policy if exists "custom_catalog_read" on public.custom_catalog;
drop policy if exists "custom_catalog_write" on public.custom_catalog;

drop policy if exists "custom_catalog_authenticated_read" on public.custom_catalog;
create policy "custom_catalog_authenticated_read" on public.custom_catalog
  for select to authenticated
  using (auth.uid() = owner_id or is_shared = true);

drop policy if exists "custom_catalog_owner_insert" on public.custom_catalog;
create policy "custom_catalog_owner_insert" on public.custom_catalog
  for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "custom_catalog_owner_update" on public.custom_catalog;
create policy "custom_catalog_owner_update" on public.custom_catalog
  for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "custom_catalog_owner_delete" on public.custom_catalog;
create policy "custom_catalog_owner_delete" on public.custom_catalog
  for delete to authenticated
  using (auth.uid() = owner_id);

-- app_config: holds the household Gemini key.
-- WARNING: every signed-in account can read and replace the key. This is safe only while
-- sign-ups are limited to the household (Supabase > Authentication).
-- Nobody can delete through the app, and only the gemini_api_key row can be written.

drop policy if exists "Authenticated users can read app_config" on public.app_config;
create policy "Authenticated users can read app_config" on public.app_config
  for select to authenticated
  using (true);

drop policy if exists "Authenticated users can write app_config" on public.app_config;

drop policy if exists "app_config_gemini_key_insert" on public.app_config;
create policy "app_config_gemini_key_insert" on public.app_config
  for insert to authenticated
  with check (key = 'gemini_api_key');

drop policy if exists "app_config_gemini_key_update" on public.app_config;
create policy "app_config_gemini_key_update" on public.app_config
  for update to authenticated
  using (key = 'gemini_api_key') with check (key = 'gemini_api_key');

commit;

-- ---------------------------------------------------------------- New projects only: photo storage
-- AI exercise photos use a public bucket named exercise-images, stored under <user id>/.
-- An existing project already has its own bucket and policies, so this stays commented out.
--
-- insert into storage.buckets (id, name, public)
--   values ('exercise-images', 'exercise-images', true) on conflict (id) do nothing;
-- create policy "exercise_images_owner_all" on storage.objects
--   for all to authenticated
--   using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = auth.uid()::text)
--   with check (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- Review live policies (read-only)
-- select tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies where schemaname in ('public', 'storage')
-- order by tablename, policyname;
