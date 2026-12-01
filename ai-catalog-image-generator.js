/**
 * Basement Lab · AI 2-Stage Exercise Image Generator & Supabase Storage Sync
 * Uses Gemini Native Image Generation (gemini-3.1-flash-image -> gemini-nano-banana-2.1 fallback),
 * compresses both Setup & Peak frames via offscreen <canvas> (640px max width, JPEG 0.82),
 * uploads to Supabase Storage bucket 'exercise-images', and persists URLs in custom_catalog.
 */
(function (global) {
  'use strict';

  const IMAGE_MODELS = [
    'gemini-3.1-flash-image',
    'gemini-nano-banana-2.1',
    'gemini-3.1-flash-lite-image'
  ];

  function compressDataUrl(dataUrl, maxWidth = 640, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (err) => reject(err);
      img.src = dataUrl;
    });
  }

  function dataUrlToBlob(dataUrl) {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  async function generateSingleStageImage(apiKey, promptText) {
    let lastError = null;

    for (const model of IMAGE_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              responseModalities: ['IMAGE']
            }
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          lastError = new Error(`Model ${model} HTTP ${response.status}: ${errText}`);
          continue;
        }

        const json = await response.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((p) => p.inlineData && p.inlineData.data);

        if (imgPart) {
          const mime = imgPart.inlineData.mimeType || 'image/jpeg';
          return `data:${mime};base64,${imgPart.inlineData.data}`;
        }
        lastError = new Error(`Model ${model} returned no inlineData image.`);
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('All Gemini image models failed to generate an image.');
  }

  async function uploadToSupabaseBucket(supabaseClient, userId, exerciseName, stage, compressedDataUrl) {
    if (!supabaseClient || !userId) return compressedDataUrl;

    const cleanSlug = String(exerciseName || 'exercise')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const filePath = `${userId}/${cleanSlug}_${stage}_${Date.now()}.jpg`;
    const blob = dataUrlToBlob(compressedDataUrl);

    const { error } = await supabaseClient.storage
      .from('exercise-images')
      .upload(filePath, blob, {
        contentType: 'image/jpeg',
        upsert: true
      });

    if (error) {
      console.error('[BasementAIImage] Supabase upload error:', error.message);
      return compressedDataUrl;
    }

    const { data: pubData } = supabaseClient.storage
      .from('exercise-images')
      .getPublicUrl(filePath);

    return pubData?.publicUrl || compressedDataUrl;
  }

  async function generateAndSaveTwoStageImages({
    exercise,
    apiKey,
    supabaseClient = null,
    userId = null,
    onStatus = () => {}
  }) {
    if (!apiKey) throw new Error('Gemini API key is required to generate AI exercise photos.');
    if (!exercise || !exercise.name) throw new Error('Valid exercise object is required.');

    const equipNote = exercise.equipment === 'Band'
      ? 'using a fabric/latex resistance loop or tube band'
      : exercise.equipment === 'Dumbbell'
      ? 'using a sleek black hex dumbbell'
      : 'using strict bodyweight only (no weights)';

    const baseStyle = [
      'Clean, realistic instructional fitness photography in a modern home gym studio with neutral matte dark-slate wall and rubber gym flooring.',
      'Athletic adult wearing fitted dark athletic training gear, bright even studio lighting, crisp anatomical form visibility, full body in frame, square 1:1 composition, zero text or watermarks.'
    ].join(' ');

    onStatus('Generating Stage 1 (Setup) photo...');
    const setupPrompt = `${baseStyle} Exercise: "${exercise.name}" (${equipNote}). STAGE 1 — STARTING / SETUP POSITION: ${exercise.topCue || exercise.cue?.[0] || 'Starting setup alignment'}.`;
    const rawTop = await generateSingleStageImage(apiKey, setupPrompt);
    const compressedTop = await compressDataUrl(rawTop, 640, 0.82);

    onStatus('Generating Stage 2 (Peak) photo...');
    const peakPrompt = `${baseStyle} Exercise: "${exercise.name}" (${equipNote}). STAGE 2 — PEAK CONTRACTION / END POSITION: ${exercise.bottomCue || exercise.cue?.[2] || 'Peak contraction position'}. Match the exact same athlete, outfit, camera angle, and gym background as a sequential form demonstration.`;
    const rawBottom = await generateSingleStageImage(apiKey, peakPrompt);
    const compressedBottom = await compressDataUrl(rawBottom, 640, 0.82);

    onStatus('Uploading to Supabase Storage...');
    const finalTopUrl = await uploadToSupabaseBucket(supabaseClient, userId, exercise.name, 'setup', compressedTop);
    const finalBottomUrl = await uploadToSupabaseBucket(supabaseClient, userId, exercise.name, 'peak', compressedBottom);

    const catalogMap = JSON.parse(localStorage.getItem('basement_custom_catalog') || '{}');
    const updatedEntry = {
      ...(catalogMap[exercise.name] || {}),
      ...exercise,
      customPhotoTop: finalTopUrl,
      customPhotoBottom: finalBottomUrl,
      updatedAt: new Date().toISOString()
    };
    catalogMap[exercise.name] = updatedEntry;
    localStorage.setItem('basement_custom_catalog', JSON.stringify(catalogMap));

    if (supabaseClient && userId) {
      onStatus('Syncing to shared database...');
      const cleanId = String(exercise.name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      const rowId = `${userId.slice(0, 8)}_${cleanId}`;
      const { error: dbErr } = await supabaseClient
        .from('custom_catalog')
        .upsert({
          id: rowId,
          owner_id: userId,
          is_shared: true,
          data: updatedEntry,
          updated_at: new Date().toISOString()
        }, { onConflict: 'owner_id,id' });

      if (dbErr) {
        console.error('[BasementAIImage] custom_catalog upsert error:', dbErr.message);
      }
    }

    onStatus('Done!');
    return {
      topUrl: finalTopUrl,
      bottomUrl: finalBottomUrl,
      entry: updatedEntry
    };
  }

  global.BasementAIImage = {
    IMAGE_MODELS,
    compressDataUrl,
    generateAndSaveTwoStageImages
  };
})(typeof window !== 'undefined' ? window : globalThis);
