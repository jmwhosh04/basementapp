# Basement Lab · AI Strategy & Coaching Blueprint (`AI_COACHING_BLUEPRINT.md`)

**Overarching Goal:** Keep you healthy, consistent, progressing within your home-gym equipment envelope, and injury-free over the long term.

---

## 1. How Compiled Sports-Science Math & Live Gemini AI Work Together

Basement Lab pairs a **Deterministic Physiological Compilation Layer (`BasementDB.compileAthleteAnalytics`)** and **Shared Engine Layer (`BasementEngine`)** with **Live Gemini AI Coaching** so the AI reasons over derived sports-science metrics rather than raw logs:

### What Deterministic Code Compiles & Enforces (`basement-db.js`, `basement-engine.js`, & `basement-exercises.js`)
- **Fractional Per-Muscle Weekly Volume Ledger:** Every exercise in `basement-exercises.js` is tagged with `primaryMovers` (`1.0` set) and `secondaryMovers` (`0.5` set) across 14 anatomical muscle groups (`quads`, `hamstrings`, `glutes`, `lats`, `upper_back`, `chest`, `front_delts`, `side_delts`, `rear_delts`, `calves`, `tibialis`, `adductors`, `abductors`, `core`). `compileAthleteAnalytics()` computes rolling 7-day fractional sets against goal-calibrated weekly targets, automatically reducing targets on `Tight` (`0.6x`) and `Sore ⊘` (`0.0x`) zones so volume redistributes to fresh muscles.
- **Acute:Chronic Workload Ratio (ACWR):** Computes `7-day acute / (42-day chronic / 6)` separately for **Strength Tonnage** and **Running/Impact Load** with an `insufficient_history` guard (`BUILDING BASELINE`) when chronic history is thin, and flags spikes (`>= 1.5x`) on `1. Hub` and in Module 4.
- **Double-Progression, 50-lb Dumbbell Cap & Exercise Rotation Engine:** Computes per-exercise next prescriptions (`lastWeight`, `lastReps`, `lastRpe` -> `nextWeight`, `nextReps`, or 4s-eccentric / 2s-pause / unilateral escalation at the 50-lb cap) alongside `daysSinceLast` and 14-day frequency rotation memory.
- **RPE Drift & Rep-Velocity (`secPerRep`) Decay Detection:** Uses a `±2.5 lb` matched-load tolerance band and 3-session smoothing to compare matched-load RPE and `secPerRep` tempo against baselines and catch neuromuscular fatigue early.
- **Composite Fatigue Index & Active Auto-Deload:** Synthesizes 7-day RPE, ACWR spikes, RPE drift, rep-velocity slowdown, soreness frequency, and `sleepHours` into a `0–100` fatigue score (`shouldAutoDeload`). When `shouldAutoDeload` is true (or `Deload` phase is active), `BasementEngine.buildSessionEffortGameplan()` and `totalRoundsCount` enforce **2 rounds** and an **RPE 7.0** cap, surfacing `deloadReasonSummary` on `1. Hub`.
- **Shared Engine & Model Fallback Chains (`basement-engine.js` & `basement-ai.js`):** Centralizes phase normalization, directive parsing, effort gameplans, time-first cardio prescriptions, and redline alerts in `BasementEngine`, while `BasementAI` provides automatic model fallbacks (`gemini-3-flash-preview` -> `gemini-2.5-flash` for text; `gemini-3.1-flash-image` -> `gemini-2.5-flash-image` for images) and live `⚡ Test Key` verification in `index.html`.

### What Live Gemini AI Owns (Coaching & Adaptation)
- **Daily Circuit, Blind-Spot & Swap Synthesis (`1. Hub`):** Uses the compiled muscle ledger, double-progression targets, recency memory, active/historical injury attribution, and `basement_trainer_directives` (`autoInjectLifts`, `targetRpeCap`, `cardioSwapDirective`) to sequence a locked 6–7 station circuit (`✨ AI COACHED`), discover blind spots, and suggest same-muscle swaps, clamping all AI outputs to deterministic safety rails (50-lb DB cap, `2.5 lb` increments, `5–30` reps, `25–90s` rest, and session RPE caps).
- **Conversational Voice & "Why This Workout?" Rationale (`1. Hub`):** Pre-workout check-ins, post-workout debriefs, in-card exercise Q&A, and `Why This Workout?` all route through `BasementAI.generateText()` so every conversational reply inherits model fallback and reflects today's soreness, check-in note, and `/100` readiness.
- **Injury Accountability, Lead-Up Audits & Monthly Deep Correlations (`2. Profile` & `4. Trainer`):** Tracks `training_overload`, `mixed`, and `external_only` injury attribution with progressive tissue-tolerance baselines and a cached 30-day Deep AI Correlation Audit.
