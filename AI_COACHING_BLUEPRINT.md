# Basement Lab · AI Strategy & Coaching Blueprint (`AI_COACHING_BLUEPRINT.md`)

**Overarching Goal:** Keep you healthy, consistent, progressing within your home-gym equipment envelope, and injury-free over the long term.

---

## 1. How Compiled Sports-Science Math & Live Gemini AI Work Together

Basement Lab pairs a **Deterministic Physiological Compilation Layer (`BasementDB.compileAthleteAnalytics`)** with **Live Gemini AI Coaching** so the AI reasons over derived sports-science metrics rather than raw logs:

### What Deterministic Code Compiles & Enforces (`basement-db.js` & `basement-exercises.js`)
- **Fractional Per-Muscle Weekly Volume Ledger:** Every exercise in `basement-exercises.js` is tagged with `primaryMovers` (`1.0` set) and `secondaryMovers` (`0.5` set) across 14 anatomical muscle groups. `compileAthleteAnalytics()` computes rolling 7-day fractional sets against goal-calibrated weekly targets, automatically reducing targets on `Tight` (`0.6x`) and `Sore ⊘` (`0.0x`) zones so volume redistributes to fresh muscles.
- **Acute:Chronic Workload Ratio (ACWR):** Computes `7-day acute / (42-day chronic / 6)` separately for **Strength Tonnage** and **Running/Impact Load**, flagging spikes (`>= 1.5x`) on `1. Hub` and in Module 4.
- **Double-Progression & 50-lb Dumbbell Cap Engine:** Computes per-exercise next prescriptions (`lastWeight`, `lastReps`, `lastRpe` $\rightarrow$ `nextWeight`, `nextReps`, or 4s-eccentric / 2s-pause / unilateral escalation at the 50-lb cap) alongside `daysSinceLast` rotation memory.
- **RPE Drift & Rep-Velocity (`secPerRep`) Decay Detection:** Compares matched-load RPE and `secPerRep` tempo against historical baselines to catch neuromuscular fatigue before joint breakdown.
- **Composite Fatigue Index & Auto-Deload:** Synthesizes 7-day RPE, ACWR spikes, RPE drift, rep-velocity slowdown, soreness frequency, and `sleepHours` into a `0–100` fatigue score that triggers deloads when needed.

### What Live Gemini AI Owns (Coaching & Adaptation)
- **Daily Circuit, Time-First Run / Walk, & Rest Architecture (`1. Hub`):** Uses the compiled muscle ledger, double-progression targets, recency memory, active/historical injury attribution, and `basement_trainer_directives` to sequence a locked 6–7 station circuit (`✨ AI COACHED`) or a time-first `Run / Walk` / `Row` session inside `[targetDurationMin, targetDurationMax]`.
- **Injury Accountability, Lead-Up Audits & Monthly Deep Correlations (`2. Profile` & `4. Trainer`):** Tracks `training_overload`, `mixed`, and `external_only` injury attribution with progressive tissue-tolerance baselines and a cached 30-day Deep AI Correlation Audit.
