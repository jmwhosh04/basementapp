# Basement Lab · Builder Rules (System Architecture, UI Layout & Guardrails — v4)

**Agent Directive:** Read this entire specification before writing, editing, or refactoring any code. Every `localStorage` key, module filename, mobile layout constraint, sub-tab structure, and biomechanical guardrail below is a hard invariant.

---

# 1. System Architecture & Shared Data Bus

Basement Lab is a **mobile-first, 4-module AI personal training and home-gym coaching suite** designed around a single reactive `localStorage` data bus (paired with Supabase auth and cloud sync via `basement-db.js`) so all standalone modules and the Master Suite Wrapper (`index.html`) stay synchronized in real time via `storage`, `focus`, and `visibilitychange` listeners.

## Standalone Modules & Master Wrapper

| Scope | Module Name | Filename | Required Sub-Tabs / Views |
| :---: | :---- | :---- | :---- |
| **Wrapper** | Master Suite Wrapper (4-Tab Bottom Dock) | `index.html` | Bottom Dock: `🏋️ 1. Hub` \| `🎯 2. Profile` \| `📚 3. Catalog` \| `🧠 4. Trainer` |
| **Module 1** | Daily Hub, Guided Player & Calendar | `basement-hub-circuit.html` | Top 2 Tabs: `1. Today's Circuit` \| `2. Calendar & Logs` (+ Full-Screen `Guided Player` & `🛠️ Manual Build` overlays) |
| **Module 2** | Coach Context & Goals Engine | `basement-coach-profile.html` | Top 4 Tabs: `1. Goals` \| `2. Injuries (N)` \| `3. Life & Prefs` \| `4. AI Sim` |
| **Module 3** | Smart Catalog & Visual Form Coach | `basement-catalog.html` | Search + Category Pills + Equipment Pills + `★ Favs` / `🎯 Goal Lifts` + Header `+ AI Add Lift` Modal |
| **Module 4** | AI Pro Trainer & Performance Lab | `basement-analytics.html` | Top 3 Tabs: `1. AI Pro Trainer` \| `2. E1RM & Volume` \| `3. Correlations` |

## Shared Storage Contract (`localStorage` Keys)

- **`basement_coach_context`**: Per-user athlete profile (`birthDate`, `heightFeet`, `heightInches`, `weightLbs` — initialized empty/null by default), Primary Goal, optional Secondary Goal (`~30%`), Mesocycle Phase, 50-lb Dumbbell Cap Progression Mode, Exercise Preferences (`★` & `⊘`), Dynamic Body Readiness (`readinessScore` `/100`), Local Muscle Soreness (`sorenessMap` across 6 zones on `1. Hub`), Real-Life Physical Loads (`externalLifeLoads`), Temporary & Historical Injuries (`activeTemporaryInjuries` with `attribution` [`training_overload` | `mixed` | `external_only`], `contributingContext`, and `prior7dStrainSnapshot`), Adaptive Tissue Tolerance Baselines (`tissueToleranceBaselines`), Chronic Guardrails (`chronicGuardrails`), Training Preferences (`trainingPreferences`), and Session Window (`targetDurationMin`, `targetDurationMax`).
- **`basement_logs`**: Strength workout logs (`id`, `date`, `exercise`, `weight`, `bandLevel`, `reps`, `rpe`, `durationSec`, `secPerRep`, plus `selectionSource` and prescribed-vs-actual audit fields).
- **`basement_cardio_logs`**: Cardio session logs (`id`, `date`, `modality` [`Rowing` | `Treadmill Run` | `Treadmill Walk` | `Outdoor Run`], `duration`, optional `distance`, `incline`, `resistance`, `meters`, `rpe`, plus `selectionSource` and prescribed-vs-actual audit fields).
- **`basement_sauna_logs`**: Traditional Sauna sessions (`id`, `date`, `duration`, `type`, `timing`).
- **`basement_custom_catalog`**: Custom exercises, overridden 2-stage human photo slugs, custom photo URLs, and custom Quick Cues.
- **`basement_trainer_directives`**: Closed-loop coaching directives published by Module 4 (`targetRpe`, `targetRpeCap`, `hasActiveRpeCap`, `coachTakeSummary`, `recoveryFocus`, `cardioSwapDirective`, `earlyWarningKeywords`, `injuryLeadUpSummary`, `autoInjectLifts`) and mirrored in real time by Module 1.
- **`basement_ai_correlations_v1`**: Cached monthly/on-demand Deep AI Correlation Audit (`lastScannedAt`, `logCountAtScan`, `findings` with `categoryBadge`, `effectScore`, `headline`, `detail`, `groupALabel`/`groupAVal`, `groupBLabel`/`groupBVal`, and `matchedDates`), synced to Supabase `user_state` (`key: 'ai_correlations'`).

---

# 2. Module-Specific Functional Invariants

1. **Module 1 (`basement-hub-circuit.html`):**
   - **Time-First `Run / Walk` & `Row` Modality:** The middle switcher pill reads `🏃 Run / Walk (XXm)` where `XX` is dynamically prescribed by the Pro Trainer within `[targetDurationMin, targetDurationMax]`. Cardio prescriptions define duration, incline, and RPE/pace intent (`Tempo Run`, `Steady Aerobic Run / Walk`, or `Recovery Walk`) without hardcoding target miles; distance is recorded as an optional actual telemetry output.
   - **Conditional Redline & Injury-Trajectory Banner:** Renders a high-visibility alert banner on `1. Hub` *only* when a redline RPE cap (`<=7.0`), 7-day redline strain (`>=8.8`), tissue-tolerance baseline proximity, or pre-injury early-warning keyword match is active.
2. **Module 2 (`basement-coach-profile.html`):**
   - **Injury Attribution & Adaptive Baselines:** Logging an injury captures `attribution` (`training_overload`, `mixed`, `external_only`), `contributingContext`, and `prior7dStrainSnapshot`. Training-linked injuries establish progressive `tissueToleranceBaselines` that increase as healthy weeks accumulate rather than imposing permanent hard blocks.
3. **Module 4 (`basement-analytics.html`):**
   - **Injury Accountability & Lead-Up Correlation:** `COACH'S TAKE` acknowledges accountability when a past or active injury was linked to prior workout fatigue/overload, and `3. Correlations` scans multi-injury lead-up windows alongside `basement_trainer_notes` via a cached 30-day Deep AI Correlation Audit (`✨ Run Deep Scan`).
