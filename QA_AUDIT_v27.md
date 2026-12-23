# QA audit: Basement Lab v27

Run 2026-12-22 against the v27 files, which were not changed. Test list: `QA_TEST_SUITE.md` (14.01–14.160, 151 tests).

**Result: 124 pass, 27 fail.** The 27 failures come from 15 separate problems.

**Update, 2026-12-22: problems 1, 2 and 3 are fixed.** Tests 14.08, 14.24, 14.51 and 14.148 now pass, leaving 23 of the original 151 failing. The full suite was rerun and nothing that passed before now fails. Test 14.51 was rewritten because the demo button was removed, and 14.161 was added for joint protection.

**Second update, same day: problems 4, 5, 6 and 12 are fixed.** Tests 14.32, 14.33, 14.34, 14.44, 14.63, 14.64, 14.79 and 14.143 now pass, leaving 15 of the original 151 failing. The full suite was rerun and nothing that passed before now fails. 14.63 and 14.64 were reworded: two of the three suggested lifts were already in the catalog under another name, so they are not saved twice. 14.162 was added for photos. Problems 7–11 and 13–15 are still open.

Some photos show a close relative of the lift, because the library has no exact match: Pike Push-Up (handstand push-up), Bird-Dog (superman), Hollow-Body Hold (dead bug), Wall Sit (free-standing squat), Bulgarian Split Squat and Step-Up (weighted or with a knee raise), both Romanian deadlift variants (stiff-leg dumbbell deadlift), and the band lat pulldown and woodchop (cable versions).

**Third update, same day: problems 8 and 9 are fixed.** Tests 14.21 and 14.133 now pass, leaving 13 of the original 151 failing. The full suite was rerun and nothing that passed before now fails. Tests 14.163 and 14.164 were added. Hard effort now caps the next session at RPE 7.5, and deloads only if it lasts 3 or more lifting days in a week. Problems 7, 10, 11 and 13–15 are still open.

**Fourth update, same day: problem 7 is closed by removing the AI simulator.** Test 14.30 now covers only the JSON viewer, and passes. Test 14.68 is retired. That leaves 11 of the original tests failing. Problems 10, 11 and 13–15 are still open.

**Fifth update, same day: Trainer views rebuilt.** The three time ranges showed one shared text, although 14.70 had been marked as passing. They are now `This Week`, `Big Picture` and `Progress`. Also fixed: cloud loading stopped at 1,000 rows, target effort used the oldest sets, the 30-day audit counted sets as workouts, and out-of-date coach notes reached the circuit AI. Tests 14.165–14.167 were added. Later the same day, an account-switch leak was fixed: activities could be copied to a second user who signed in without the first signing out (14.168).

**Test list cleanup, same day.** 14.108 and 14.127 were retired because they contradicted the current design. Twelve duplicates were retired: 14.61, 14.71, 14.73, 14.74, 14.84, 14.88, 14.89, 14.98, 14.99, 14.100, 14.101 and 14.107. Outdated wording was corrected in 14.14, 14.21, 14.47, 14.78, 14.109, 14.110, 14.111, 14.115, 14.116 and 14.132. No test was retired for failing: 14.73 and 14.101 fail for problems still covered by 14.49 and 14.19. The Trainer label `Auto-Fed to Next Circuit` was removed from the app because it was not true.

**Voice update, 2026-12-23: problem 11 is fixed.** The player read only the one-line reminder. It now reads the full catalog instructions and warning in the warm-up and round 1, and 14.142 passes. The cardio warm-up also skipped its first drill (14.170).

**v27.1, 2026-12-23:** each new set now records why its lift and load were chosen (14.171). Some lift names were missing from the catalog lookup and took on a 50 lb squat's details, so first-time weights could be far too heavy (14.172). Both are fixed.

**v27.1, later the same day:** on a cardio day, the warning banner and the receipt still described the hidden lift circuit. Both now follow the day type (14.173).

**v27.1, injury limits:** the lower back limit was counted back from the day the injury was logged, and light lifts counted as back sets. Both are fixed (14.174).

The rest of this report describes v27 before those fixes.

## How it was tested

The real app ran in a headless Edge browser at phone size, plus desktop size for the layout test. Sign-in, Supabase and Gemini were simulated, using made-up athlete data. Failures were checked again by running a second test or reading the code.

**Not tested. A pass here does not cover these:**
- Live Gemini: whether its real answers are good, and whether your key and its models work
- Live Supabase: the real security rules and real sync
- A real phone: touch feel, screen lock, the installed-app view
- Real microphone input and how the voice actually sounds
- Google sign-in

## Problems found

### Fix first

**1. Knee, hip, ankle and elbow/wrist injuries do not change the circuit** (14.24, 14.08)
With each injury logged, the app still offered lifts that load that joint. A knee injury still gave Dumbbell Walking Lunge. Gemini is told about the injury, but nothing checks its answer, and the lift cards show no warning. A lasting knee rule in Profile, and saying "I tweaked my knee" at check-in, also left lunges in. Back and shoulder protection both work.
Cause: `getBlockedLiftReason`, `basement-engine.js:136`, only knows about back and shoulders.

**2. "+ Load 8w Demo Logs" replaces your history on the phone and puts fake workouts in your cloud account** (14.51)
The button shows even when you have real logs. One tap replaced the real lifts on the device. The next save uploaded six fake lifts. Real cloud rows survived and came back on reload, now mixed with the fake ones. It also loads only about two weeks of data, not eight.
Cause: `seedDemoLogs`, `basement-analytics.html:1789`. **Don't tap this button until it is fixed.**

**3. The first debrief on a new account loses its instructions** (14.148)
The note saves, but the queued lift and weight cap are silently dropped. Accounts that already have trainer instructions work correctly.
Cause: the stored value is the text `null`, which `basement-hub-circuit.html:3182` does not handle.

### Fix next

**4. 18 of 130 lifts have broken photos** (14.33, 14.34)
Checked against the live photo library; the links return "not found". The lifts:
- Dumbbell: Romanian Deadlift, Single-Leg Romanian Deadlift, B-Stance Romanian Deadlift, Skull Crusher, Seated Calf Raise, Weighted Crunch, Sit-Up to Overhead Press
- Bodyweight: Diamond Push-Up, Pike Push-Up, Bulgarian Split Squat, Wall Sit, Step-Up (High Bench), Bird-Dog, Hollow-Body Hold
- Band: Single-Arm Lat Pulldown, External Rotation, Standing Hip Flexor March, Half-Kneeling Woodchop

Searching "abduction" in the photo picker also finds nothing, because the library calls it "Thigh Abductor".

**5. A 0% incline saves as 1% from the Hub** (14.79, 14.143)
The Calendar form saves 0% correctly, but does not show the over-1.5% warning.
Cause: `basement-hub-circuit.html:2899`.

**6. "Save to Catalog" on blind-spot lifts does not save to the catalog** (14.63, 14.64)
The lift joins today's circuit only. Cause: `basement-hub-circuit.html:4605`.

**7. The AI Sim scenarios are fixed text** (14.68, 14.30)
Scenario A was the same with and without logged lifts, and Scenario C has four lifts instead of six. Only "Live AI Sim" responds to you.

**8. No warning when you approach the workload that hurt you before** (14.133)
After a past back injury at 6 sets a week, 12 sets triggered nothing. The app stores the limit but never compares it. `basement-engine.js:596`.

**9. Hard-effort handling** (14.21)
- The player offers RPE 8.5 then 9.5, with no 9.0 (`basement-player.html:348`). That skews the effort average the trainer relies on.
- Four or more sets averaging 9 go straight to a deload at RPE 7.0. The documented 7.5 step is never reached. This errs on the safe side.

### Minor

**10.** AI pattern findings are not sorted by strength, so "Top 2" may not be the top two (14.49, 14.73).
**11.** The player's voice never speaks the "Watch out for" caution. The browser's backup voice splits "8.0" into "8." and "0." (14.142).
**12.** A failed photo shows as broken in the Hub, with no placeholder (14.32, 14.44). This makes problem 4 more visible.
**13.** Profile and Catalog do not refresh when you return to the app (14.55, 14.57). Switching tabs does refresh them.
**14.** The exercise AI coach is missing from Catalog cards (14.94). Debrief notes do not show on the Trainer tab when AI is on, although the AI does receive them (14.93).
**15.** Small items: body weight accepts 9999 (14.19); two pairs of lifts share a cue (14.106); reminder text is 13px, not 14px (14.109); warm-up drills have no form button, only tap-the-photo (14.77).

## Worth knowing, though the tests pass

- **Favorites barely matter without AI.** Of eight favorites tried one at a time, one made the rules-built circuit. This bears on the concern about being stuck in a small list of lifts.
- **Edits made offline are lost on reload,** because the cloud copy wins (14.145).
- **Deletions made offline come back** if you sign out before reconnecting (14.18).
- **Outdated test wording:** 14.14, 14.115, 14.127, and the tests written for the old player inside the Hub.

## Every test

| Test | Name | Result | Note |
|---|---|---|---|
| 14.01 | Uncluttered Header & Live Readiness Bar | Pass |  |
| 14.02 | Cumulative Pro Trainer Recommendation Engine | Pass | Player confirmed 2 rounds in Deload |
| 14.03 | Consecutive Run Guardrail & Recovery Walk Shift | Pass |  |
| 14.04 | User-Configurable Consecutive-Day & Cardio Rules | Pass |  |
| 14.05 | Dynamic Run / Walk & Row Layout, Auto-Hiding Guided Warm-Up & Telemetr | Pass |  |
| 14.06 | Today's Gameplan & Target RPE Strip | Pass |  |
| 14.07 | Pro Trainer-Driven Gameplan & 🧠 Why This Workout? Drawer Placement | Pass |  |
| 14.08 | Pro Trainer-Guided & Anti-Overload Circuit Lineup | **FAIL** | Finding 1 |
| 14.09 | Guided Circuit Player Core Loop | Pass |  |
| 14.10 | Full-Catalog Dynamic Step 0 & Pre-Cardio Warm-Up Rotation | Pass |  |
| 14.11 | Pro Trainer-Coached Dynamic Inter-Station Rest Timers | Pass |  |
| 14.12 | Station Stop-to-Rest TUT Capture & Inline Actual Reps/RPE Logger | Pass | But RPE 9.0 is missing from the buttons (finding 9) |
| 14.13 | Session RPE & Log Persistence | Pass |  |
| 14.14 | Post-Circuit Traditional Sauna Minutes-Only Logger | Pass | Button wording in the test is out of date |
| 14.15 | Cardio Session Logging | Pass |  |
| 14.16 | Inline Visual Calendar Grid & Direct Day-Tap Logging | Pass | Calendar legend omits Activity |
| 14.17 | Retroactive Calendar Quick Loggers | Pass |  |
| 14.18 | Log Entry Deletion | Pass | Known gap: signing out forgets offline deletions |
| 14.19 | Athlete Baseline Profile Configuration | **FAIL** | Finding 15 |
| 14.20 | Primary Goal & Optional Secondary Goal Allocation | Pass |  |
| 14.21 | Mesocycle Phase Switching & Cumulative RPE/History Adaptation | **FAIL** | Finding 9 |
| 14.22 | 50-lb Dumbbell Cap Progression Mode | Pass |  |
| 14.23 | Personal Exercise Preferences | Pass |  |
| 14.24 | Expiring Temporary Injuries | **FAIL** | Finding 1 |
| 14.25 | Chronic Guardrails Add, Toggle, Inline Edit & Delete | Pass |  |
| 14.26 | 6-Zone Interactive Muscle Soreness | Pass |  |
| 14.27 | Non-Gym "Real Life" Physical Load Items | Pass |  |
| 14.28 | Step 0 Primer Assembly & basement_coach_context.stepZeroPrimers Persis | Pass |  |
| 14.29 | User-Configurable Spacing Rules, Weekly Frequency & Target Window | Pass |  |
| 14.30 | Holistic AI Conflict Simulator | **FAIL** | Finding 7 |
| 14.31 | Catalog Completeness & Dual-Tier Filtering | Pass |  |
| 14.32 | Zero Broken Images & Graceful Fallback | **FAIL** | Finding 12 |
| 14.33 | Canonical Slug Corrections | **FAIL** | Finding 4 |
| 14.34 | Side-by-Side 2-Stage Card Thumbnails & In-Modal 873-Exercise Global Da | **FAIL** | Finding 4 |
| 14.35 | AI Exact 2-Stage Photo Generator & Custom Direct Image URLs | Pass |  |
| 14.36 | Favorite Toggle | Pass | But a favorite rarely changes the rules-built lineup (see notes) |
| 14.37 | Banned Toggle | Pass |  |
| 14.38 | Quick Cue Display & Custom Override Persistence | Pass |  |
| 14.39 | 50-lb Cap Alternative Prescriptions | Pass |  |
| 14.40 | Search Filter Precision | Pass |  |
| 14.41 | Form Card Detail View | Pass |  |
| 14.42 | Custom Exercise Creation | Pass |  |
| 14.43 | Shared Household Catalog Sync | Pass |  |
| 14.44 | Asset Fallback Resilience | **FAIL** | Finding 12 |
| 14.45 | Interactive SVG Brzycki E1RM Progression Line Chart & 50-lb Cap Coach | Pass |  |
| 14.46 | 7-Day Acute vs. 6-Week Chronic Workload Rollups & 2. E1RM & Volume Car | Pass |  |
| 14.47 | Conversational Pro Trainer Clipboard, Conditional Lower-Leg Armor Rati | Pass | Set counts include half-credit for secondary muscles, by design |
| 14.48 | Multi-Horizon RPE & Tempo/TUT Calibration | Pass |  |
| 14.49 | Monthly Deep AI Correlation & Injury Audit + Empirical Fallback | **FAIL** | Finding 10 |
| 14.50 | Automatic Closed-Loop Trainer Directive Sync | Pass |  |
| 14.51 | 8-Week Demo History Seeder | **FAIL** | Finding 2 |
| 14.52 | Cardio Aerobic Base & Incline/Resistance Tracking Across Modules 1 & 4 | Pass |  |
| 14.53 | Sauna Heat Volume Analytics | Pass |  |
| 14.54 | Graceful Empty-Log / Low-Sample State Handling | Pass |  |
| 14.55 | Reactive Cross-Module localStorage Event Bus | **FAIL** | Finding 13 |
| 14.56 | Strict 50-lb Dumbbell Hardware Ceiling Across All 4 Modules | Pass |  |
| 14.57 | Window Focus & Visibility Listeners | **FAIL** | Finding 13 |
| 14.58 | Mandatory Authentication Gate | Pass |  |
| 14.59 | Multi-User Supabase Cloud Hydration, RLS Isolation & Snapshot Switchin | Pass |  |
| 14.60 | Post-Workout Congratulations Lock & Anti-Double-Submit Guard | Pass |  |
| 14.61 | Pre-Cardio Guided Warm-Up Auto-Hide & Skip Warm-Up → Flow | Pass |  |
| 14.62 | Rowing Resistance | Pass |  |
| 14.63 | Station Swap Drawer | **FAIL** | Finding 6 |
| 14.64 | AI Blind-Spot Detector & Stabilizer Discovery Adoption | **FAIL** | Finding 6 |
| 14.65 | Full-Screen Manual Circuit Builder Overlay | Pass |  |
| 14.66 | Conditional Pre-Session Sauna Caution Advisory Banner | Pass |  |
| 14.67 | AI Profile Interview | Pass |  |
| 14.68 | Holistic AI Conflict & Anti-Overload Simulator | **FAIL** | Finding 7 |
| 14.69 | Universal 2-Stage Side-by-Side Thumbnails & 873-Exercise Photo Picker  | Pass |  |
| 14.70 | Multi-Horizon Conversational AI Pro Trainer Clipboard | Pass |  |
| 14.71 | Integrated Follow-Up Q&A & Voice Trainer Agent | Pass |  |
| 14.72 | Goal Block Milestone & Maintenance Graduation Advisor | Pass |  |
| 14.73 | Cached Monthly Deep AI Correlation Audit & Ranked A/B Cards | **FAIL** | Finding 10 |
| 14.74 | Interactive SVG Brzycki E1RM Progression Line Chart | Pass |  |
| 14.75 | Centered Mobile-First Column | Pass |  |
| 14.76 | Zero QA Test IDs or Debug Harness Buttons in Production UI | Pass |  |
| 14.77 | Guided Player Collapsible Show Full Form & Traps ▼ Drawer | **FAIL** | Finding 15 |
| 14.78 | Guided Player Finish Set → | Pass |  |
| 14.79 | Run / Walk Incline Input & Guardrail Warning | **FAIL** | Finding 5 |
| 14.80 | Day-2 Complementary Lift Banner | Pass |  |
| 14.81 | On-Card Conflict Warning & 1-Tap Safe Swap | Pass |  |
| 14.82 | Monthly Calendar Navigation | Pass |  |
| 14.83 | AI Custom Goal Builder | Pass |  |
| 14.84 | Training Preferences & Cadence Rules Toggle | Pass |  |
| 14.85 | Target Duration & Window Configuration | Pass |  |
| 14.86 | Catalog Photo Fixer | Pass |  |
| 14.87 | Catalog Search & + AI Add Lift Custom Exercise Flow | Pass |  |
| 14.88 | Shared JSON Contract Inspector Modal | Pass |  |
| 14.89 | Skip Warm-Up → Auto-Hide Behavior on Run / Walk & Row Cards | Pass |  |
| 14.90 | Guided Pre-Run / Walk & Pre-Row Step 0 Mobility Warm-Up Player + Auto- | Pass |  |
| 14.91 | Catalog Card Metadata, Equipment & Target Muscles Display | Pass |  |
| 14.92 | Pre-Workout Daily Check-In Gate | Pass |  |
| 14.93 | Post-Workout Voice Debrief on Congrats Card | **FAIL** | Finding 14 |
| 14.94 | In-Card Voice-First AI Exercise Coach | **FAIL** | Finding 14 |
| 14.95 | Natural Spoken AI Voice Output, Punctuation Pacing & Immediate Cutoff | Pass |  |
| 14.96 | Exercise Card Quick-Cue Visibility & Modal Vertical Layout Order | Pass |  |
| 14.97 | Primary Goal Selection & Custom AI Goal Builder in Profile | Pass |  |
| 14.98 | Secondary Goal Selection, Clear & Custom Add in Profile | Pass |  |
| 14.99 | Target Workouts Per Week | Pass |  |
| 14.100 | Chronic Guardrails Toggle, Delete & Add in Profile | Pass |  |
| 14.101 | Editable Athlete Baseline Anthropometrics | Pass |  |
| 14.102 | Mobile Viewport & Fixed 4-Tab Bottom Dock Visibility | Pass |  |
| 14.103 | In-Place Modal Open After Deep Scroll Without Forced Top-Jump | Pass |  |
| 14.104 | Flicker-Free Auth & Storage Sync | Pass |  |
| 14.105 | AI 2-Stage Photo Compression, Supabase Storage Upload & custom_catalog | Pass |  |
| 14.106 | Unique Exercise-Specific Cues & Verified Slugs | **FAIL** | Finding 15 |
| 14.107 | Guided Player Skip Set Option | Pass |  |
| 14.108 | Single-Card In-Place Replacement & Next-Exercise Preview During Rest | Pass |  |
| 14.109 | Streamlined Circuit Header, Extra-Large Start/Stop Button & Larger Rem | **FAIL** | Finding 15 |
| 14.110 | Overall Circuit Set Counter | Pass |  |
| 14.111 | Lift Name Directly Above Images & Target RPE Inside Start Button | Pass |  |
| 14.112 | Dynamic AI Goal Rotation | Pass |  |
| 14.113 | Open-Ended AI Profile Interview Routing to Structured Rules | Pass | Needs an AI key; without one only body stats are extracted |
| 14.114 | Repeated Selected Circuit Lineup Across Rounds | Pass |  |
| 14.115 | Dynamic /100 Body Readiness Engine Across Workout Logs, Consecutive Da | Pass | Trainer tab shows no readiness badge; test wording out of date |
| 14.116 | Zero Duplicate Guided Player Cards in DOM | Pass |  |
| 14.121 | Daily Hub Pre-Workout DOMS Selector, Conditional Lower-Leg Armor Ratio | Pass |  |
| 14.127 | Conversational Exercise-Free "Why This Workout?" Drawer & Compact Day- | Pass | Names lifts on purpose since 14.148; test wording out of date |
| 14.128 | Unified Module 4 Pro Trainer ↔ Module 1 Daily Hub RPE Cap & Rationale  | Pass |  |
| 14.129 | Cardio Prescription vs. Actual Audit | Pass |  |
| 14.130 | Time-First Run / Walk Modality & Profile Window Scaling | Pass |  |
| 14.131 | Injury Attribution | Pass |  |
| 14.132 | Cached Monthly Deep AI Correlation Audit & Multi-Injury Lead-Up Scanne | Pass |  |
| 14.133 | Conditional Redline & Injury-Trajectory Guard Banner on 1. Hub | **FAIL** | Finding 8 |
| 14.134 | Model Fallback Chain & ⚡ Test Key Diagnostic | Pass |  |
| 14.135 | Closed-Loop autoInjectLifts, Alias Normalization & Deload Rounds | Pass |  |
| 14.136 | Fractional Muscle Volume Ledger, ACWR & Cache Busting | Pass |  |
| 14.137 | Single-Copy BasementEngine Delegation Across Hub & Trainer | Pass |  |
| 14.138 | Dedicated 🏈 + Add Activity Voice Pill & Sport / Life Load Lane | Pass |  |
| 14.139 | Profile-Driven 🧘 Pilates / Yoga | Pass |  |
| 14.140 | Athlete Anthropometrics | Pass |  |
| 14.141 | Structured AI Summarization & Pro Trainer Signals on Profile | Pass |  |
| 14.142 | Guided Circuit Voice Briefings | **FAIL** | Finding 11 |
| 14.143 | Dynamic Catalog Warm-Up Selection & Walk Incline Persistence | **FAIL** | Finding 5 |
| 14.144 | Collapsible 🧠 Explain These Numbers to Me Drawer & Q&A in Module 4 | Pass |  |
| 14.145 | Inline Calendar & Log Entry Editor | Pass | Known gap: offline edits are overwritten on reload |
| 14.146 | Household Supabase app_config Gemini Key Auto-Hydration | Pass |  |
| 14.147 | Swapped & Customized Station Lock Across Tab Switches & Guided Player  | Pass |  |
| 14.148 | Closed-Loop 21-Day Post-Workout Debrief Directives & 🧠 Why This Worko | **FAIL** | Finding 3 |
| 14.149 | Goal Block Week Inference, Profile Week Stepper & Cross-Module Persist | Pass |  |
| 14.150 | Dedicated Focus Workout Player | Pass |  |
| 14.151 | AI Circuit Persistence & Honest Source Label | Pass | Label reads "http 503" |
| 14.152 | Back Protection & Avoid List Under Every Lift Name | Pass |  |
| 14.153 | Queued Lifts Share the Circuit | Pass |  |
| 14.154 | Progression Uses the Final Working Set | Pass |  |
| 14.155 | Shoulder Protection Blocks, Not Just Warns | Pass |  |
| 14.156 | Automatic Queue Lifts Expire, Debrief Lifts Do Not | Pass |  |
| 14.157 | Newer Trainer Instructions Survive a Failed Upload | Pass |  |
| 14.158 | Hub Soreness Reaches Profile Warm-Ups | Pass |  |
| 14.159 | One History per Lift Across Its Names | Pass |  |
| 14.160 | Thumb-Size Save Button in the Focus Player | Pass |  |