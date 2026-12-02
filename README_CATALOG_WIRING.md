# Clean Integration Guide (Zero Duplicate Files)

## 1. Delete `ai-catalog-image-generator.js`
Remove `ai-catalog-image-generator.js` from your repo and do **not** add a `<script>` tag for it. Everything already lives inside your shared `basement-ai.js` and `basement-db.js`.

## 2. Replace `basement-exercises.js`
Upload the included `basement-exercises.js` to your repo root. It includes:
- All **130 exercises** (`70 Dumbbell`, `30 Bodyweight`, `30 Band`)
- Fixed `free-exercise-db` slugs for **Banded Clamshell** (`Groiners`), **Side-Lying Hip Abduction** (`Thigh_Abductor`), **Copenhagen Side-Plank** (`Side_Bridge`), **Tibialis Wall Raise** (`Ankle_Circles`), and **Suitcase Carry** (`Dumbbell_Side_Bend`)
- Array-only `basement_custom_catalog` merging (matching `BasementDB.hydrateUserFromCloud`)

## 3. Two Small Updates in `basement-catalog.html`

### A. Update `getExercisePhoto(ex, stage)` to prefer saved custom photos first:
```javascript
getExercisePhoto(ex, stage = 'top') {
  if (!ex) return '';
  if (stage === 'bottom' && ex.customPhotoBottom) return ex.customPhotoBottom;
  if (stage !== 'bottom' && ex.customPhotoTop) return ex.customPhotoTop;
  if (window.BasementExercises && typeof window.BasementExercises.getImagesForExercise === 'function') {
    const imgs = window.BasementExercises.getImagesForExercise(ex);
    return stage === 'bottom' ? imgs.bottom : imgs.top;
  }
  const idx = stage === 'bottom' ? '1.jpg' : '0.jpg';
  return `${PHOTO_CDN}/${ex.slug}/${idx}`;
}
```

### B. Add the `"✨ Generate AI 2-Stage Photo"` button & method in `basement-catalog.html` routed through `BasementAI` + `BasementDB`:
In `data()`:
```javascript
isGeneratingImage: false,
imageGenStatus: ''
```

In your Form Card modal (under the Setup & Peak images):
```html
<button
  @click="generateAiExercisePhotos(selectedExercise)"
  :disabled="isGeneratingImage"
  class="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-emerald-500/30 disabled:opacity-50 transition"
>
  <span v-if="!isGeneratingImage">✨ Generate AI 2-Stage Photo</span>
  <span v-else>⏳ {{ imageGenStatus || 'Generating AI Form Photos...' }}</span>
</button>
```

In `methods`:
```javascript
async generateAiExercisePhotos(exercise) {
  if (!window.BasementAI || !window.BasementAI.hasApiKey()) {
    alert('Please save your Gemini API key first.');
    return;
  }
  const user = window.BasementDB?.getCurrentUser?.();
  if (!user || !user.id) {
    alert('Please sign in first so photos sync to Supabase.');
    return;
  }

  this.isGeneratingImage = true;
  try {
    const equipDesc = exercise.equipment === 'Band'
      ? 'using a resistance loop or tube band'
      : exercise.equipment === 'Dumbbell'
      ? 'using a sleek black hex dumbbell'
      : 'using strict bodyweight only';

    const styleBase = 'Clean, realistic instructional fitness photography in a modern home gym studio with dark slate wall and rubber flooring, athletic adult in fitted dark workout gear, bright even studio lighting, full body in frame, square 1:1, no text or watermarks.';

    this.imageGenStatus = 'Generating Stage 1 (Setup)...';
    const topRes = await window.BasementAI.generateImage({
      prompt: `${styleBase} Exercise: "${exercise.name}" (${equipDesc}). STAGE 1 STARTING SETUP POSITION: ${exercise.topCue || exercise.cue?.[0] || 'Starting setup alignment'}.`
    });
    if (!topRes.ok || !topRes.dataUrl) {
      throw new Error(`Setup image failed (${topRes.reason})`);
    }
    const topJpeg = await window.BasementAI.compressDataUrlToJpeg(topRes.dataUrl, 640, 0.82);

    this.imageGenStatus = 'Generating Stage 2 (Peak)...';
    const botRes = await window.BasementAI.generateImage({
      prompt: `${styleBase} Exercise: "${exercise.name}" (${equipDesc}). STAGE 2 PEAK CONTRACTION POSITION: ${exercise.bottomCue || exercise.cue?.[2] || 'Peak contraction position'}. Match the exact same athlete, outfit, camera angle, and gym studio.`
    });
    if (!botRes.ok || !botRes.dataUrl) {
      throw new Error(`Peak image failed (${botRes.reason})`);
    }
    const botJpeg = await window.BasementAI.compressDataUrlToJpeg(botRes.dataUrl, 640, 0.82);

    this.imageGenStatus = 'Uploading to Supabase Storage...';
    const topUrl = await window.BasementDB.uploadCatalogImage(user.id, exercise.name, 'setup', topJpeg);
    const bottomUrl = await window.BasementDB.uploadCatalogImage(user.id, exercise.name, 'peak', botJpeg);

    const updatedItem = {
      ...exercise,
      customPhotoTop: topUrl,
      customPhotoBottom: bottomUrl,
      updatedAt: new Date().toISOString()
    };

    // Keep basement_custom_catalog strictly as an Array
    const customArr = window.BasementDB.readJson(window.BasementDB.STORAGE_KEYS.CUSTOM_CATALOG, []);
    const arr = Array.isArray(customArr) ? [...customArr] : [];
    const idx = arr.findIndex((x) => x && x.name && x.name.toLowerCase() === updatedItem.name.toLowerCase());
    if (idx >= 0) arr[idx] = { ...arr[idx], ...updatedItem };
    else arr.push(updatedItem);
    window.BasementDB.writeJson(window.BasementDB.STORAGE_KEYS.CUSTOM_CATALOG, arr);

    this.imageGenStatus = 'Syncing to shared catalog...';
    await window.BasementDB.syncCustomCatalogItemToCloud(updatedItem);

    exercise.customPhotoTop = topUrl;
    exercise.customPhotoBottom = bottomUrl;
    if (typeof this.loadCatalog === 'function') this.loadCatalog();
    window.BasementDB.notifyFrames('storage');
  } catch (err) {
    console.error('AI photo generation failed:', err);
    alert('AI photo generation failed: ' + err.message);
  } finally {
    this.isGeneratingImage = false;
    this.imageGenStatus = '';
  }
}
```
