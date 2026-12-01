# Basement Lab · 130-Exercise Catalog & AI 2-Stage Image Generator Pack

## Files Included

1. **`basement-exercises.js`** (Drop-in replacement for your repository root)
   - Expands `BASE_EXERCISES` from 22 lifts to **130 exercises**:
     - **70 Dumbbell** exercises (within your 50-lb dumbbell cap, bench, and home-gym envelope)
     - **30 Bodyweight** exercises
     - **30 Resistance Band** exercises
   - Every exercise includes full **14-muscle taxonomy mapping** (`primaryMovers` & `secondaryMovers`), unique exercise-specific `quickCue`, `topCue`, `bottomCue`, 4-step `cue` instructions, `trap` warnings, `science` notes, and verified `yuhonas/free-exercise-db` 2-stage photo slugs.

2. **`ai-catalog-image-generator.js`** (Upload to your repository root & include via `<script src="ai-catalog-image-generator.js"></script>` in `basement-catalog.html`)
   - Powers the **`✨ Generate AI 2-Stage Photo`** button inside your Exercise Form Card modal.
   - Uses Gemini native image generation (`gemini-3.1-flash-image` with automatic fallback to `gemini-nano-banana-2.1` and `gemini-3.1-flash-lite-image`).
   - Compresses both **Stage 1 (Setup)** and **Stage 2 (Peak)** images via `<canvas>` (`640px` max width, JPEG `0.82`).
   - Uploads both JPEGs to your **`exercise-images`** Supabase Storage bucket and saves the public URLs (`customPhotoTop` / `customPhotoBottom`) into `public.custom_catalog` (`is_shared: true`) so both you and Heather immediately see the upgraded photos across devices.

---

## Wiring the Button in `basement-catalog.html`

1. Add `<script src="ai-catalog-image-generator.js"></script>` right after `<script src="basement-exercises.js"></script>`.
2. Inside your Exercise Form Card modal (right below the `1. SETUP` and `2. PEAK` photo boxes), place the button:

```html
<button
  @click="handleGenerateAiPhoto(selectedExercise)"
  :disabled="isGeneratingImage"
  class="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-emerald-500/30 disabled:opacity-50 transition"
>
  <span v-if="!isGeneratingImage">✨ Generate AI 2-Stage Photo (Save to DB)</span>
  <span v-else>⏳ {{ imageGenStatus || 'Generating 2-Stage AI Form Photos...' }}</span>
</button>
```

3. Add the Vue method to `basement-catalog.html` (and declare `isGeneratingImage: false, imageGenStatus: ''` in `data()`):

```javascript
async handleGenerateAiPhoto(exercise) {
  const apiKey = localStorage.getItem('gemini_api_key') || window.GEMINI_API_KEY;
  if (!apiKey) {
    alert('Please add your Gemini API key first.');
    return;
  }
  this.isGeneratingImage = true;
  this.imageGenStatus = 'Starting AI studio render...';
  try {
    const sb = window.BasementDB?.getClient?.() || window.supabaseClient || null;
    const userId = window.BasementDB?.getCurrentUserId?.() || this.currentUser?.id || null;

    const result = await window.BasementAIImage.generateAndSaveTwoStageImages({
      exercise,
      apiKey,
      supabaseClient: sb,
      userId,
      onStatus: (msg) => { this.imageGenStatus = msg; }
    });

    exercise.customPhotoTop = result.topUrl;
    exercise.customPhotoBottom = result.bottomUrl;
    this.exercises = window.BasementExercises.getAllExercises();
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error(err);
    alert('AI image generation failed: ' + err.message);
  } finally {
    this.isGeneratingImage = false;
    this.imageGenStatus = '';
  }
}
```
