# Basement Lab · Supabase Schema & Sync Reference

Reference for the Supabase tables, access rules, `localStorage` keys and sync behavior in Basement Lab (app build v27). `rls_policies.sql` in the project root is the only SQL file. Update both files in the same build as any change to a table, policy or sync rule in `basement-db.js`.

**Verified against:** `basement-db.js` v27 and table exports from December 2026. Not verified: live policies, live column types, and the live columns of `activity_logs` and `app_config`, which had no export.

## 1. Tables

| Table | Primary Key | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `public.strength_logs` | `(user_id, id)` | Owner only | Strength sets, loads, bands, RPE, set timing, and prescription/source details in `extra` |
| `public.cardio_logs` | `(user_id, id)` | Owner only | Run/walk, rowing and Pilates/yoga sessions, with prescribed-vs-actual details in `extra` |
| `public.sauna_logs` | `(user_id, id)` | Owner only | Sauna duration, type and timing |
| `public.trainer_notes` | `(user_id, id)` | Owner only | Check-ins (`pre_workout`) and debriefs (`post_workout`) |
| `public.activity_logs` | `(user_id, id)` | Owner only | Dated sport/life load, kept apart from strength set counts |
| `public.user_state` | `(user_id, key)` | Owner only | JSON state: `coach_context`, `trainer_directives`, `ai_correlations` |
| `public.custom_catalog` | `(owner_id, id)` | Signed-in users read shared rows; owner writes | Custom and AI-resolved exercises, photos and cues |
| `public.app_config` | `(key)` | Signed-in users read; insert/update only for `gemini_api_key` | Household Gemini key |

### Columns

| Table | Columns besides the primary key |
| :--- | :--- |
| `strength_logs` | `date`, `exercise`, `weight`, `band_level`, `reps`, `rpe`, `duration_sec`, `sec_per_rep`, `extra`, `created_at` |
| `cardio_logs` | `date`, `modality`, `duration`, `distance`, `incline`, `resistance`, `meters`, `rpe`, `extra`, `created_at` |
| `sauna_logs` | `date`, `duration`, `type`, `timing`, `extra`, `created_at` |
| `trainer_notes` | `date`, `note_type`, `content`, `extra`, `created_at` |
| `activity_logs` | `date`, `label`, `duration_min`, `perceived_rpe`, `extra`, `created_at` (not confirmed live) |
| `user_state` | `value`, `updated_at` |
| `custom_catalog` | `is_shared`, `data`, `updated_at` |
| `app_config` | `value`, `updated_at` |

The log tables have `created_at`, **not** `updated_at`. The app neither sends nor reads it, so it shows when a row was first saved, not when it was last edited.

### Fields saved in `extra`

`syncLogsToCloud()` uploads only the fields below. **A new field is silently dropped from the cloud unless it is added there.** That includes the planned decision tags (`decisionBasis`, `basisDetail`, `loadBasis`, `appVersion`).

- `strength_logs`: `setNumber`, `totalSets`, `selectionSource`, `prescribedWeight`, `prescribedReps`, `prescribedRpe`, `prescribedRestSec`
- `cardio_logs`: `selectionSource`, `aiRecommendedModality`, `prescribedModality`, `prescribedDuration`, `prescribedDistance`, `prescribedIncline`, `prescribedResistance`, `prescribedRpe`
- `trainer_notes`: `time`, `aiReply`
- `activity_logs`: `regions`, `impactLevel`, `systemicLoad`, `injuryRiskFlags`, `notes`
- `sauna_logs`: none

### Photo storage

AI exercise photos upload to the `exercise-images` storage bucket under `<user id>/`. The app uses public URLs, so the bucket must allow public reads.

## 2. Access Rules

- Every policy applies to signed-in users only. Never add a policy without `to authenticated`: the app's public key ships in the page, so anyone could use it.
- Postgres allows access if any policy passes. Adding a stricter policy does nothing while a looser one remains.
- Every signed-in account can read and replace the Gemini key. This is safe only while sign-ups are limited to the household.

## 3. `localStorage` Keys & Sign-In Loading

| Key | Cloud copy | Which copy wins on load |
| :--- | :--- | :--- |
| `basement_coach_context` | `user_state` `coach_context` | Cloud, over local, over `DEFAULT_COACH_CONTEXT`; then `syncGoalBlockWeek()` runs |
| `basement_trainer_directives` | `user_state` `trainer_directives` | Newest by `updatedAt`; a newer local copy is re-uploaded. Every write must set `updatedAt` |
| `basement_ai_correlations_v1` | `user_state` `ai_correlations` | Cloud |
| `basement_logs`, `basement_cardio_logs`, `basement_activity_logs`, `basement_sauna_logs`, `basement_trainer_notes` | Matching log table | Merged by `id`: cloud wins for a shared `id`, local-only rows are kept, deleted IDs are skipped |
| `basement_custom_catalog` | `custom_catalog` (own and shared rows) | Merged by exercise `name`; cloud fields win |
| `basement_gemini_api_key` | `app_config` `gemini_api_key` | Cloud, when present |

## 4. Deletions, Snapshots & Sign-Out

- `basement_deleted_ids_v1` lists deleted IDs for the five log tables. `syncLogsToCloud()` deletes those rows, then clears each ID once Supabase confirms.
- `saveUserCacheSnapshot(userId)` saves the user's context, logs, notes, directives and correlation cache on the device. `syncTrainerDirectivesToCloud()` refreshes it so a reload does not restore older directives. The snapshot does not include deleted IDs.
- `clearActiveUserLocalState()` clears the user's keys plus `basement_active_circuit_progress`, `basement_active_modified_circuit_v1`, `basement_active_ai_circuit_v1`, `basement_temp_injuries` and `basement_deleted_ids_v1`. It leaves `basement_custom_catalog` and `basement_gemini_api_key` on the device.

## 5. Known Gaps (Not Fixed in v27)

| Gap | Effect |
| :--- | :--- |
| Rows load in one request, with no paging or sort order | Supabase returns 1,000 rows per request by default. Past that, a new device can miss sets with no warning. Fix this before any user reaches 1,000 strength sets |
| Cloud wins for logs with the same `id` | An edit that failed to upload is replaced by the older cloud copy on reload |
| Sign-out clears deleted IDs | A deletion that has not synced can come back |
| Sign-out keeps the Gemini key on the device | The next person using that browser can still use the key |
