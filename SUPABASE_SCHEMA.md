# Basement Lab · Supabase Schema & Sync Reference

Canonical reference for all 8 live Supabase tables, composite primary keys, Row Level Security (RLS) policies, `localStorage` cache keys, tombstone deletion, and hydration/sync contracts in Basement Lab (app build v27).

## 1. Live Tables & Composite Primary Keys

| Table | Primary Key | RLS Scope | Purpose |
| :--- | :--- | :--- | :--- |
| `public.strength_logs` | `(user_id, id)` | Owner-only (`auth.uid() = user_id`) | Strength sets, loads, band levels, RPE, TUT (`duration_sec`, `sec_per_rep`), and `extra` prescription/source metadata |
| `public.cardio_logs` | `(user_id, id)` | Owner-only (`auth.uid() = user_id`) | Run/walk, rowing, and Pilates/yoga sessions plus `extra` prescription-vs-actual audit fields |
| `public.sauna_logs` | `(user_id, id)` | Owner-only (`auth.uid() = user_id`) | Traditional dry sauna duration, type, and timing (`Post-Lift`, `Post-Run`, `Standalone Recovery`) |
| `public.trainer_notes` | `(user_id, id)` | Owner-only (`auth.uid() = user_id`) | Pre-workout check-ins (`pre_workout`) and post-workout debriefs (`post_workout`) with `extra.aiReply` |
| `public.custom_catalog` | `(owner_id, id)` | Shared household read (`is_shared = true` or owner); owner write | Custom and AI-resolved exercises, 2-stage photo slugs/URLs, and cue overrides |
| `public.user_state` | `(user_id, key)` | Owner-only (`auth.uid() = user_id`) | Keyed JSON state: `coach_context`, `trainer_directives`, and `ai_correlations` |
| `public.activity_logs` | `(user_id, id)` | Owner-only (`auth.uid() = user_id`) | Dated incidental sport/life load events separate from hypertrophy set counts |
| `public.app_config` | `(key)` | Authenticated read/write | Shared household configuration (e.g., `gemini_api_key`) |

## 2. `localStorage` Keys & Hydration Rules

- `basement_coach_context` -> `user_state` (`key = 'coach_context'`): Merged with `DEFAULT_COACH_CONTEXT` on hydrate; runs `syncGoalBlockWeek()` when `primaryGoal` is present.
- `basement_trainer_directives` -> `user_state` (`key = 'trainer_directives'`): Every write must set `updatedAt`. On cloud hydration, compare `cloudTs` (`updated_at` / `value.updatedAt`) against `localTs` (`localDir.updatedAt`) so newer local debrief updates are not overwritten by stale cloud rows.
- `basement_ai_correlations_v1` -> `user_state` (`key = 'ai_correlations'`): Cached monthly/on-demand Deep AI Correlation Audit payload.
- `basement_logs`, `basement_cardio_logs`, `basement_activity_logs`, `basement_sauna_logs`, `basement_trainer_notes`: Merged by `id` via `_mergeById()` while filtering out tombstoned IDs.
- `basement_custom_catalog`: Merged by `name` from `custom_catalog` rows matching `owner_id` or `is_shared = true`.
- `basement_gemini_api_key`: Auto-hydrated from `app_config` (`key = 'gemini_api_key'`) on sign-in; updated via `syncSharedGeminiKeyToCloud()`.

## 3. Tombstones & Sign-Out Cleanup

- `basement_deleted_ids_v1` tracks deleted IDs per table (`strength_logs`, `cardio_logs`, `activity_logs`, `sauna_logs`, `trainer_notes`) and executes explicit `.delete()` calls during `syncLogsToCloud()` before clearing confirmed tombstones.
- `saveUserCacheSnapshot(userId)` caches user state prior to sign-out or account switches; `syncTrainerDirectivesToCloud()` refreshes the snapshot so reloads do not restore older directives.
- `clearActiveUserLocalState()` clears all active user keys plus circuit-lock caches (`basement_active_circuit_progress`, `basement_active_modified_circuit_v1`, `basement_active_ai_circuit_v1`, `basement_temp_injuries`, and `basement_deleted_ids_v1`).
