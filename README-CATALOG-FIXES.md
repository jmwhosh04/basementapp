# Basement Lab Catalog & Visual Coach Patch

## What Was Updated
1. **`basement-exercises.js`**
   - Flagged the 26 exercises with mismatched images, proxy slugs, or form discrepancies (`needsVisualFix: true`) so you can easily spot and fix them.
   - Removed the `Banded_Clamshell -> Groiners` slug override that displayed a mismatched hip/plank stretch.
   - Updated `primaryMovers` and `muscles` on biceps curls and triceps extensions so arm sets are tracked under `Biceps` and `Triceps` (with `MUSCLE_TAXONOMY_LABELS` and `Biceps` / `Triceps` support) instead of mislabeling them as `upper_back` or `front_delts`.

2. **`basement-catalog.html`**
   - Upgraded `generateAiExercisePhotos()` with `buildVisualBlueprint()` so the generator reads **all** exercise fields (`name`, `equipment`, `category`, `muscles`, `quickCue`, `topCue`, `bottomCue`, `cue`, and `trap`), converts `trap` form pitfalls into explicit avoidance rules, and maintains visual continuity between Stage 1 (Setup) and Stage 2 (Peak).

## How to Upload to GitHub
Extract `basement-exercises.js` and `basement-catalog.html` from this ZIP and replace the existing files in your repository (`jmwhosh04/basementapp`), then commit and push.
