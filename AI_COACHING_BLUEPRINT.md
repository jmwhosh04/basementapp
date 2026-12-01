# Basement Lab · AI Strategy & Coaching Blueprint (`AI_COACHING_BLUEPRINT.md`)

**Overarching Goal:** Keep you healthy, consistent, progressing within your home-gym equipment envelope, and injury-free over the long term.

---

## 1. How AI & Guardrails Work Together

Basement Lab pairs **Live Gemini AI Coaching** (judgment, synthesis, context-aware adaptation, and voice guidance) with **Deterministic Safety & Math Guardrails** (hardware limits, spacing rules, and exact workload math) so you get intelligent personal training without risky AI hallucinations or slow/broken math.

### What Live Gemini AI Owns (Coaching & Adaptation)
- **Daily Circuit, Time-First Run / Walk, & Rest Architecture (`1. Hub`):**
  - Prescribes both strength circuits and **time-first `Run / Walk` or `Row` sessions** scaled dynamically within your profile's `[targetDurationMin, targetDurationMax]` window (e.g., `25–40 min`)—letting effort/pace intent (`Tempo Run` vs. `Steady Aerobic Run / Walk` vs. `Low-Impact Recovery Walk`) adapt to your readiness and fatigue rather than hardcoding distance targets.
  - Surfaces a **conditional Redline & Injury-Trajectory Alert** directly on `1. Hub` whenever 7-day RPE redlines (`>=8.8`), an active RPE recovery cap is published, current workload approaches an adaptive tissue-tolerance baseline, or check-in notes match pre-injury early-warning cues.
  - Sequences a locked 6–7 station circuit (`✨ AI COACHED`) that cycles cleanly across all rounds, calibrates loads/reps/tempo/rest timers (`25–90s`), and delivers a conversational, exercise-free trainer rationale (`🧠 Why This Workout?`).
- **Injury Attribution, Adaptive Tissue Tolerance & Multi-Injury Lead-Up Audits (`2. Profile` & `4. Trainer`):**
  - Captures whether each temporary injury was `training_overload`, `mixed` (external sport/activity combined with prior training fatigue), or `external_only`, snapshotting the preceding 7-day workload (`prior7dStrainSnapshot`).
  - Uses training-linked snapshots as **progressive monitoring baselines** (evolving upward as you stay injury-free) rather than permanent hard ceilings, and audits multi-injury lead-ups alongside pre/post-workout check-in notes (`basement_trainer_notes`) to spot early warning signs.
- **Cached Monthly Deep AI Correlation Audit (`4. Trainer`):**
  - Runs an unbounded AI correlation scan across all logs, injuries, and pre/post-workout notes on a 30-day cadence (or 20+ new logs, plus manual `✨ Run Deep Scan`), caching verified Group A vs. Group B evidence and matched dates in `basement_ai_correlations_v1` / Supabase `user_state`.

### What Deterministic Code Owns (Safety Rails & Exact Math)
- **Home-Gym Hardware Clamps:** Dumbbells capped `0–50 lb`, resistance bands, bench, treadmill, rower (`Resistance 1–30`), and Traditional Sauna.
- **Hard Cadence & Injury Rules:** Enforces user-configured spacing rules (such as max consecutive lift days and avoiding back-to-back runs), protects active temporary injuries (`expiresAt >= todayIso`), and archives historical injuries for longitudinal lead-up correlation.
- **Exact Metrics:** Calculates Brzycki E1RM ($E1RM = w \times \frac{36}{37 - r}$) and 7-day/42-day workload rollups.

---

## 2. Anti-Drift Rules for Future Development

1. **Time-First Cardio Prescriptions:** Never hardcode fixed mileage targets on `Run / Walk` prescriptions; let duration scale within `[targetDurationMin, targetDurationMax]` and prescribe pace/RPE intent while recording distance as an optional actual telemetry output.
2. **Progressive Tissue Tolerance (Monitor, Don't Permanently Lock):** Treat historical `prior7dStrainSnapshot` values from `training_overload` / `mixed` injuries as adaptive monitoring baselines that progress upward during healthy weeks, surfacing awareness nudges rather than permanent exercise bans.
3. **Keep Safety Rails & Two-Way Directives Intact:** Always clamp AI outputs to home-gym hardware limits and sync `basement_trainer_directives` + `basement_ai_correlations_v1` cleanly across Module 4 and Module 1.
