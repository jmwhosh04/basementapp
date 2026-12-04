# Basement Lab · Builder Rules (System Architecture, UI Layout & Guardrails — v7.7)

**Agent Directive:** Read this entire specification before writing, editing, or refactoring any code. Every `localStorage` key, module filename, shared engine contract, mobile layout constraint, sub-tab structure, and biomechanical guardrail below is a hard invariant.

---

# 1. System Architecture & Shared Data Bus

Basement Lab is a **mobile-first, 4-module AI personal training and home-gym coaching suite** built as static HTML/JS modules with pinned CDN dependencies (`vue@3.5.13` and `@supabase/supabase-js@2.49.1`), Supabase auth and cloud sync (`basement-db.js`), a shared pure coaching engine (`basement-engine.js`), a shared AI/voice/fallback wrapper (`basement-ai.js`), and a shared exercise catalog + muscle taxonomy (`basement-exercises.js`).

## Standalone Modules, Shared Engines & Master Wrapper

| Scope | Module / Engine Name | Filename | Required Sub-Tabs / Responsibilities |
| :---: | :---- | :---- | :---- |
| **Wrapper** | Master Suite Wrapper (4-Tab Bottom Dock) | `index.html` | Bottom Dock: `🏋️ 1. Hub` \| `🎯 2. Profile` \| `📚 3. Catalog` \| `🧠 4. Trainer` + `🔑 Gemini API Key` modal with `⚡ Test Key` |
| **Module 1** | Daily Hub, Guided Player & Calendar | `basement-hub-circuit.html` | Top 2 Tabs: `1. Today's Circuit` (with `🏈 + Add Activity` voice/text pill next to `🛠️ Manual Build`) \| `2. Calendar & Logs` (with `🏈 + Log Activity` & calendar dots) (+ Full-Screen `Guided Player` & `🛠️ Manual Build` overlays) |
| **Module 2** | Coach Context & Goals Engine | `basement-coach-profile.html` | Top 4 Tabs: `1. Goals` \| `2. Injuries (N)` \| `3. Life & Prefs` (`Biological Sex`, `Birthdate`, `Weight`, `Height`, `Days/Wk`, `Min/Max`, `Sleep (h)`) \| `4. AI Sim` |
| **Module 3** | Smart Catalog & Visual Form Coach | `basement-catalog.html` | Search + Category Pills + `★` / `⊘` Preferences + `+ AI Add Lift` Modal |
| **Module 4** | AI Pro Trainer & Performance Lab | `basement-analytics.html` | Top 3 Tabs: `1. AI Pro Trainer` \| `2. E1RM & Volume` (Sport/Life Load, ACWR, Fatigue Index, Fractional Muscle Ledger, E1RM) \| `3. Correlations` |
| **Shared Data & Telemetry** | Data Bus, Auth Gate, Biometrics, Readiness & `compileAthleteAnalytics` | `basement-db.js` | Single-source `DEFAULT_COACH_CONTEXT` (with `sex: null`), `computeAthleteBiometrics`, `computeReadinessScore`, `compileAthleteAnalytics`, tombstone-safe Supabase sync across 7 tables |
| **Shared Coaching Engine** | Pure Circuit, Cold-Start, Effort/Deload, Cardio & Redline Rules | `basement-engine.js` | `computeAthleteBiometricsFromCtx`, `computeColdStartPrescription`, `normalizeMesocyclePhase`, `parseTrainerDirectives`, `buildSessionEffortGameplan`, `getStationEffortProfile`, `buildCardioPrescription`, `evaluateRedlineAlert`, `LIFT_NAME_ALIASES` |
| **Shared AI & Voice** | Gemini Fallback Chains, TTS & Dictation | `basement-ai.js` | `gemini-3-flash-preview` -> `gemini-2.5-flash` text fallback, `gemini-3.1-flash-image` -> `gemini-2.5-flash-image` image fallback, `pingTest`, `speakText`, `startDictation` (`3000ms` silence buffer) |
| **Shared Catalog & Taxonomy** | Exercise Catalog, 14-Muscle Taxonomy & Activity Profiles | `basement-exercises.js` | `BASE_EXERCISES` with `primaryMovers` & `secondaryMovers`, `MUSCLE_TAXONOMY_LABELS`, `normalizeTo14Muscles`, `inferActivityProfile`, `resolveExerciseAsync` |

## Shared Storage Contract (`localStorage` Keys & Supabase Tables)

- **`basement_coach_context`** (synced to Supabase `user_state` `key: 'coach_context'`): Athlete profile (`sex`, `birthDate`, `heightFeet`, `heightInches`, `weightLbs`), `sleepHours`, Primary Goal (`primaryGoal`), optional Secondary Goal (`secondaryGoal`), `mesocyclePhase` (`'Accumulation'` | `'Intensification'` | `'Deload'`), `dumbbellCapMode`, Exercise Preferences (`preferences` & `exercisePreferences`), `readinessScore`, `sorenessMap`, `externalLifeLoads`, `activeTemporaryInjuries` (`attribution`, `contributingContext`, `prior7dStrainSnapshot`), `tissueToleranceBaselines`, `chronicGuardrails`, `trainingPreferences`, and session window (`targetDurationMin`, `targetDurationMax`).
- **`basement_logs`** (synced to Supabase `strength_logs` with `user_id, id` PK): Strength logs (`id`, `date`, `exercise`, `weight`, `bandLevel`, `reps`, `rpe`, `durationSec`, `secPerRep`, `extra`).
- **`basement_cardio_logs`** (synced to Supabase `cardio_logs` with `user_id, id` PK): Cardio logs (`id`, `date`, `modality`, `duration`, `distance`, `incline`, `resistance`, `meters`, `rpe`, `extra`).
- **`basement_activity_logs`** (synced to Supabase `activity_logs` with `user_id, id` PK): Dated incidental sport/life load events (`id`, `date`, `label`, `durationMin`, `perceivedRpe`, `extra: { regions, impactLevel, systemicLoad, injuryRiskFlags, notes }`).
- **`basement_sauna_logs`** (synced to Supabase `sauna_logs` with `user_id, id` PK): Sauna logs (`id`, `date`, `duration`, `type`, `timing`, `extra`).
- **`basement_trainer_notes`** (synced to Supabase `trainer_notes` with `user_id, id` PK): Pre-workout check-in and post-workout debrief notes (`id`, `date`, `phase`, `transcript`, `extra`).
- **`basement_custom_catalog`** (synced to Supabase `custom_catalog` with `owner_id, id` PK, `is_shared: true`): Custom and AI-resolved exercises.
- **`basement_trainer_directives`** (synced to Supabase `user_state` `key: 'trainer_directives'`): Directives published by Module 4 (`targetRpe`, `targetRpeCap`, `hasActiveRpeCap`, `coachTakeSummary`, `recoveryFocus`, `cardioSwapDirective`, `earlyWarningKeywords`, `injuryLeadUpSummary`, `autoInjectLifts`) and consumed by Module 1.
- **`basement_ai_correlations_v1`** (synced to Supabase `user_state` `key: 'ai_correlations'`): Cached monthly/on-demand Deep AI Correlation Audit (`lastScannedAt`, `logCountAtScan`, `findings`).

---

# 2. Module-Specific Functional Invariants

1. **Module 1 (`basement-hub-circuit.html` & `basement-engine.js`):**
   - **Anthropometric Cold-Start Calibration & Age-Longevity Integration:** When an exercise has zero logged history (`recentSets.length === 0`), `computeDynamicPrescription()` delegates to `BasementEngine.computeColdStartPrescription()` so starting dumbbell weights scale deterministically by `sex`, `weightLbs`, and `age` (`masters_40_plus` / `masters_60_plus`) instead of falling back to raw catalog weights (e.g., 50 lb). Both `getAiCircuitCacheKey()` and `generateAiCircuitAndBlindSpots()` incorporate the athlete's `sex`, `age`, `weightLbs`, `heightFeet`/`heightInches`, and `longevityNotes`.
   - **Dedicated `🏈 + Add Activity` Voice Pill:** Positioned next to `🛠️ Manual Build` in Today's Gameplan using the 3-second silence voice dictation flow to log dated activities into `basement_activity_logs` / `activity_logs` without mixing activity logging into the pre-workout check-in prompt.
   - **Compiled Model & Deload Enforcement:** Consumes `BasementDB.compileAthleteAnalytics()` and delegates effort/deload gameplans, time-first cardio prescriptions, and redline alerts to `BasementEngine`. When `shouldAutoDeload` is true or `mesocyclePhase` is `'Deload'`, rounds drop to `2` and target effort caps at `RPE 7.0`.
   - **Cache-Key Invalidation:** `getAiCircuitCacheKey()` hashes date, athlete biometrics (`sex`, `age`, `weightLbs`, `heightFeet`), goal, phase, `readinessScore`, `targetRpeCap`, `sorenessMap`, check-in transcript, injuries, and `autoInjectLifts` so profile or check-in updates immediately bust stale circuit caches.
   - **Profile-Driven Modalities (`Lift Circuit`, `Run / Walk`, `Row`, & Optional `Pilates / Yoga`):** Renders modality switcher pills dynamically from `coachCtx.modalityPreferences.cardioOptions` (`treadmill`, `rower`, `pilates_yoga`), scales duration within `[targetDurationMin, targetDurationMax]`, and prescribes pace/RPE intent (`Tempo Run`, `Steady Aerobic Run / Walk`, `Recovery Walk`, `Aerobic/Recovery Row`, or `Pilates / Yoga Flow`).
2. **Module 2 (`basement-coach-profile.html`):**
   - **Complete Athlete Anthropometrics (`Biological Sex`, `Birthdate`, `Weight`, `Height`):** `DEFAULT_COACH_CONTEXT` initializes `sex: null`, `birthDate: null`, `heightFeet: null`, `heightInches: null`, and `weightLbs: null`. Module 2 exposes `Biological Sex` (`Unset` / `Female` / `Male`) in `3. Life & Prefs` and extracts `sex` alongside `birthDate`, `height`, and `weight` in the `🎤 AI Profile Interview`.
   - **Structured AI Summarization & Pro Trainer Signal Extraction (`externalLifeLoads`, `chronicGuardrails`, `trainingPreferences`):** Both the `🎤 AI Profile Interview` and inline `+ Add` inputs distill verbose statements into concise badge titles plus structured signal objects (`{ id, label, signalSummary, regions, loadLevel, fatigueWeight, coachingRule, rawNote, active }`) normalized via `BasementDB.normalizeProfileSignalItem()`, feeding weighted readiness penalties, Step 0 primers, and Module 1/4 prompts while preserving backward compatibility with plain strings.
   - **Injury Attribution & Adaptive Baselines:** Captures `attribution` (`training_overload`, `mixed`, `external_only`), `contributingContext`, and `prior7dStrainSnapshot` to build progressive `tissueToleranceBaselines` while also collecting `sleepHours` and canonical lift names (`Wall Tibialis Raise`).
3. **Module 4 (`basement-analytics.html`):**
   - **Anthropometric-Aware Coaching, Q&A & Deep Correlations:** Passes `BasementDB.computeAthleteBiometrics(coachCtx, todayIso)` (`sex`, `age`, `height`, `weight`, and `longevityNotes`) into `generateProTrainerCoaching()`, `submitFollowUp()`, and `runDeepCorrelationAudit()` so the Pro Trainer accounts for age-related tendon recovery, sex physiology, and body mass.
   - **Compiled Metrics & Structured RPE Cap:** Displays the 4th Sport / Life Load lane, ACWR (`insufficient_history` / `sweet_spot` / `elevated_caution` / `danger_spike`), Fatigue Index, 7-day fractional per-muscle volume bars (`1.0` primary / `0.5` secondary), E1RM progression, injury accountability, and monthly Deep AI Correlations, trusting structured JSON `recommendedMaxRpe` rather than prose regex scraping.
   - **Re-Entrant Storage Event Guard:** `publishDirectives()` must guard against re-entrant `storage` events (`fromStorageEvent`) so reacting to an incoming `storage` event never re-triggers `BasementDB.notifyFrames('storage')`.
4. **Suite-Wide Invariants (`index.html`, `BasementAI`, & `QA_TEST_SUITE.md`):**
   - **Centered `28rem` (`max-w-md`) Layout Across Mobile & Desktop:** `index.html` `.shell-frame` must stay capped at `max-width: 28rem` on both mobile and desktop (`@media (min-width: 640px)`) so the header, bottom dock, scrollbar, and all four `max-w-md` module iframes stay centered and flush with zero dead side margin.
   - **Single-Source AI Routing (`BasementAI`):** All Gemini text/JSON/image calls across every module must route through `window.BasementAI` (`generateText`, `generateImage`, `speakText`, `startDictation`) so model fallback (`gemini-3-flash-preview` -> `gemini-2.5-flash`) is enforced everywhere—never hardcode direct `generativelanguage.googleapis.com` `fetch()` URLs inside module HTML files.
   - **QA Companion Alignment:** All verification tests live in `QA_TEST_SUITE.md` (`Tests 14.01 – 14.140`).
