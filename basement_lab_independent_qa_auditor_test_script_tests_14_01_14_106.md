# Basement Lab · Independent QA Auditor Test Script (Tests 14.01 – 14.133)

**Companion Spec:** `Basement Lab -Builder Rules.md`

---

# Extended Test Cases (v4 Features)

| Test ID | Scope | Test Focus & Action Steps | Pass Criteria | Status |
| :--- | :--- | :--- | :--- | :--- |
| **14.130** | `[SMOKE]` | **Time-First `Run / Walk` Modality & Profile Window Scaling** — Configure `targetDurationMin: 25` and `targetDurationMax: 40` in Module 2, then switch between fresh readiness and fatigue/injury states in Module 1. | Middle modality pill renders `🏃 Run / Walk (XXm)` where `XX` scales dynamically within `[25, 40]` based on readiness/fatigue; prescription sets pace/RPE intent (`Tempo Run`, `Steady Aerobic Run / Walk`, or `Recovery Walk`) with zero hardcoded target miles, and distance is optional actual telemetry. | `[ ] PASS [ ] FAIL` |
| **14.131** | `[SMOKE]` | **Injury Attribution (`training_overload` / `mixed` / `external_only`) & Adaptive Tissue Tolerance Baselines** — Log a temporary injury in Module 2 (or via Hub pre-workout check-in) with `mixed` or `training_overload` attribution, then inspect `prior7dStrainSnapshot` and `tissueToleranceBaselines`. | Captures `attribution`, `contributingContext`, and `prior7dStrainSnapshot` (`regionSets`, `totalSets`, `avgRpe`), and establishes an adaptive `tissueToleranceBaselines` entry that progresses upward over healthy weeks without hard-locking exercises permanently. | `[ ] PASS [ ] FAIL` |
| **14.132** | `[SMOKE]` | **Cached Monthly Deep AI Correlation Audit & Multi-Injury Lead-Up Scanner** — Open Module 4 (`3. Correlations`), inspect injury lead-up & pre/post comment early-warning insights, and click `✨ Run Deep Scan`. | Caches unbounded AI correlation findings (`basement_ai_correlations_v1`) with Group A vs. Group B metrics and `matchedDates`, auto-refreshing every 30 days (or 20+ new logs), and surfaces recurring pre-injury check-in warning keywords. | `[ ] PASS [ ] FAIL` |
| **14.133** | `[SMOKE]` | **Conditional Redline & Injury-Trajectory Guard Banner on `1. Hub`** — Trigger a redline RPE cap (`<=7.0`), 7-day redline strain (`>=8.8`), tissue-tolerance proximity, or early-warning check-in token, then inspect `1. Hub` outside the `Why This Workout?` drawer. | Displays a prominent amber/rose alert banner directly on `1. Hub` when risk signals fire, and stays completely hidden on normal days. | `[ ] PASS [ ] FAIL` |
