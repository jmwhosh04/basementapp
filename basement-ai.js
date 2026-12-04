// Basement Lab · Shared AI, Gemini API Key, Model Fallback Chains, Voice & TTS Helper (basement-ai.js)
(function (global) {
  'use strict';

  const GEMINI_KEY_STORAGE = 'basement_gemini_api_key';
  const MODELS = {
    TEXT: 'gemini-3-flash-preview',
    TEXT_FALLBACK: 'gemini-2.5-flash',
    TTS: 'gemini-3.8-flash-lite-tts',
    TTS_FALLBACK: 'gemini-3.8-flash-tts',
    TTS_LEGACY: 'gemini-2.5-flash-preview-tts',
    IMAGE: 'gemini-3.1-flash-image',
    IMAGE_FALLBACK: 'gemini-2.5-flash-image'
  };

  const DEFAULT_SILENCE_MS = 3000;
  let _activeAudio = null;
  let _activeAudioUrl = null;
  let _sharedAudioCtx = null;
  let _activeBufferSource = null;
  let _speechToken = 0;
  let _activeSpeechRec = null;
  let _activeSpeechStopFn = null;

  function getApiKey() {
    try {
      const local = (global.localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
      if (local) return local;
      if (global.parent && global.parent !== global && global.parent.localStorage) {
        return (global.parent.localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
      }
    } catch (_e) {}
    return '';
  }

  function setApiKey(newKey) {
    const clean = String(newKey || '').trim();
    try {
      if (clean) {
        global.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
      } else {
        global.localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
      if (global.BasementDB && typeof global.BasementDB.notifyFrames === 'function') {
        global.BasementDB.notifyFrames('storage');
      }
    } catch (_e) {}
    return clean;
  }

  function hasApiKey() {
    return Boolean(getApiKey());
  }

  async function _callGenerateContentWithFallback(modelCandidates, body, timeoutMs) {
    const apiKey = getApiKey();
    if (!apiKey) return { ok: false, reason: 'missing_api_key', status: 0, model: '', data: null };

    let lastFailure = { ok: false, reason: 'network_error', status: 0, model: '', data: null };
    for (const modelId of modelCandidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          return { ok: true, reason: 'ok', status: res.status, model: modelId, data };
        }
        lastFailure = { ok: false, reason: `http_${res.status}`, status: res.status, model: modelId, data: null };
        // Retry next model on 404 (not found) or 400 (unsupported model/feature)
        if (res.status !== 404 && res.status !== 400) {
          break;
        }
      } catch (err) {
        clearTimeout(timer);
        lastFailure = {
          ok: false,
          reason: err && err.name === 'AbortError' ? 'timeout' : 'network_error',
          status: 0,
          model: modelId,
          data: null
        };
      }
    }
    return lastFailure;
  }

  async function generateText({ prompt, systemPrompt = '', jsonMode = false, timeoutMs = 15000 }) {
    const body = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    };
    if (systemPrompt) {
      body.systemInstruction = { parts: [{ text: systemPrompt }] };
    }
    if (jsonMode) {
      body.generationConfig = { responseMimeType: 'application/json' };
    }
    const res = await _callGenerateContentWithFallback([MODELS.TEXT, MODELS.TEXT_FALLBACK], body, timeoutMs);
    if (!res.ok) {
      return { ok: false, reason: res.reason, status: res.status, model: res.model, text: '' };
    }
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    return { ok: Boolean(text), reason: text ? 'ok' : 'empty_response', status: res.status, model: res.model, text };
  }

  async function pingTest() {
    return generateText({
      prompt: 'Reply with the single word OK.',
      timeoutMs: 8000
    });
  }

  async function generateImage({ prompt, timeoutMs = 25000 }) {
    const body = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] }
    };
    const res = await _callGenerateContentWithFallback([MODELS.IMAGE, MODELS.IMAGE_FALLBACK], body, timeoutMs);
    if (!res.ok) {
      return { ok: false, reason: res.reason, status: res.status, model: res.model, dataUrl: '' };
    }
    const part = res.data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData && p.inlineData.data);
    if (!part) {
      return { ok: false, reason: 'no_image_part', status: res.status, model: res.model, dataUrl: '' };
    }
    const mime = part.inlineData.mimeType || 'image/png';
    return { ok: true, reason: 'ok', status: res.status, model: res.model, dataUrl: `data:${mime};base64,${part.inlineData.data}` };
  }

  function compressDataUrlToJpeg(rawDataUrl, maxWidth = 640, quality = 0.82) {
    return new Promise((resolve) => {
      if (!rawDataUrl || !rawDataUrl.startsWith('data:image/')) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (_e) {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  }

  function _pcm16Base64ToWavUrl(base64Pcm, sampleRate = 24000) {
    const binaryStr = atob(base64Pcm);
    const pcmLen = binaryStr.length;
    const buffer = new ArrayBuffer(44 + pcmLen);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + pcmLen, true);
    view.setUint32(8, 0x45564157, false);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, pcmLen, true);
    for (let i = 0; i < pcmLen; i++) view.setUint8(44 + i, binaryStr.charCodeAt(i));
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  }

  let _cachedNaturalVoice = null;

  function _pickBestNaturalVoice() {
    if (!('speechSynthesis' in global)) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    if (!voices.length) return _cachedNaturalVoice;

    const enVoices = voices.filter((v) => /^en(-|_|$)/i.test(v.lang || ''));
    const pool = enVoices.length ? enVoices : voices;

    // Strongly deprioritize legacy local robotic voices (Microsoft David/Zira/Mark, espeak, generic Android)
    const isLegacyRobot = (name) => /microsoft david|microsoft zira|microsoft mark|espeak|festival|default/i.test(name || '');
    const modernPool = pool.filter((v) => !isLegacyRobot(v.name));
    const searchPool = modernPool.length ? modernPool : pool;

    const preferredPatterns = [
      /natural/i,
      /online/i,
      /neural/i,
      /google us english/i,
      /microsoft aria/i,
      /microsoft jenny/i,
      /microsoft guy/i,
      /microsoft steffan/i,
      /samantha/i,
      /ava/i,
      /allison/i,
      /daniel/i,
      /google uk english/i
    ];

    for (const pat of preferredPatterns) {
      const match = searchPool.find((v) => pat.test(v.name || ''));
      if (match) {
        _cachedNaturalVoice = match;
        return match;
      }
    }
    _cachedNaturalVoice = searchPool[0] || null;
    return _cachedNaturalVoice;
  }

  if ('speechSynthesis' in global) {
    _pickBestNaturalVoice();
    try {
      global.speechSynthesis.onvoiceschanged = () => {
        _cachedNaturalVoice = null;
        _pickBestNaturalVoice();
      };
    } catch (_e) {}
  }

  function _getAudioContext() {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!_sharedAudioCtx || _sharedAudioCtx.state === 'closed') {
      _sharedAudioCtx = new AudioCtx();
    }
    return _sharedAudioCtx;
  }

  function unlockAudio() {
    try {
      const ctx = _getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if ('speechSynthesis' in global) {
        _pickBestNaturalVoice();
        const primer = new SpeechSynthesisUtterance('');
        primer.volume = 0;
        global.speechSynthesis.speak(primer);
      }
    } catch (_e) {}
  }

  function stopSpeech() {
    _speechToken++;
    if (_activeBufferSource) {
      try { _activeBufferSource.stop(); } catch (_e) {}
      try { _activeBufferSource.disconnect(); } catch (_e) {}
      _activeBufferSource = null;
    }
    if (_activeAudio) {
      try { _activeAudio.pause(); } catch (_e) {}
      _activeAudio = null;
    }
    if (_activeAudioUrl) {
      try { URL.revokeObjectURL(_activeAudioUrl); } catch (_e) {}
      _activeAudioUrl = null;
    }
    if (global.speechSynthesis) {
      try { global.speechSynthesis.cancel(); } catch (_e) {}
    }
  }

  function _normalizeTextForSpeech(rawText) {
    return String(rawText || '')
      .replace(/[*#`_~]/g, '')
      // Expand gym shorthand so TTS pronounces naturally with proper cadence
      .replace(/\bRPE\b/g, 'R.P.E.')
      .replace(/\bDB\b/g, 'dumbbell')
      .replace(/\bDBs\b/g, 'dumbbells')
      .replace(/\blbs?\b/gi, 'pounds')
      .replace(/\bsec\b/gi, 'seconds')
      .replace(/\bmin\b/gi, 'minutes')
      .replace(/(\d+)\s*s\b/g, '$1 seconds')
      .replace(/\s*[—–]\s*/g, ', ')
      .replace(/\s*;\s*/g, '. ')
      .replace(/\s*:\s*/g, ': ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function _splitIntoNaturalClauses(text) {
    const clean = _normalizeTextForSpeech(text);
    if (!clean) return [];
    // Split on sentence endings first, keeping punctuation attached
    const rawSentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
    const chunks = [];
    for (const sent of rawSentences) {
      const s = sent.trim();
      if (!s) continue;
      // Break long sentences at natural pauses (colons, commas before conjunctions/cues) so fallback voice breathes
      if (s.length > 85) {
        const subParts = s.split(/(?<=[:,])\s+/);
        let buf = '';
        for (const part of subParts) {
          if (!buf) {
            buf = part;
          } else if ((buf.length + part.length) < 85) {
            buf += ' ' + part;
          } else {
            chunks.push(buf.trim());
            buf = part;
          }
        }
        if (buf.trim()) chunks.push(buf.trim());
      } else {
        chunks.push(s);
      }
    }
    return chunks.filter(Boolean);
  }

  function _speakChunkedWithBrowserTts(cleanText, token, onEnd) {
    if (!('speechSynthesis' in global)) {
      if (onEnd) onEnd();
      return;
    }
    const chunks = _splitIntoNaturalClauses(cleanText);
    if (!chunks.length) {
      if (onEnd) onEnd();
      return;
    }

    const bestVoice = _pickBestNaturalVoice();
    let idx = 0;

    const speakNext = () => {
      if (token !== _speechToken) return;
      if (idx >= chunks.length) {
        if (onEnd) onEnd();
        return;
      }
      const phrase = chunks[idx++];
      const utter = new SpeechSynthesisUtterance(phrase);
      if (bestVoice) utter.voice = bestVoice;

      // Subtle prosody modulation by phrase type so it doesn't drone at one flat pitch/speed
      const isQuestion = phrase.endsWith('?');
      const isCaution = /^(caution|watch out|trap|warning)/i.test(phrase);
      utter.rate = isCaution ? 0.94 : 1.01;
      utter.pitch = isQuestion ? 1.06 : (isCaution ? 0.97 : 1.01);

      const pauseAfterMs = /[.!?]$/.test(phrase) ? 240 : 140;

      utter.onend = () => {
        if (token !== _speechToken) return;
        setTimeout(speakNext, pauseAfterMs);
      };
      utter.onerror = () => {
        if (token !== _speechToken) return;
        setTimeout(speakNext, 80);
      };
      global.speechSynthesis.speak(utter);
    };

    speakNext();
  }

  function _base64ToArrayBuffer(b64) {
    const binaryStr = atob(b64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return bytes.buffer;
  }

  async function _playAudioPartViaWebAudioOrHtml(b64, mimeType, myToken, onEnd) {
    const mimeLow = String(mimeType || '').toLowerCase();
    const isWavOrEncoded = mimeLow.includes('wav') || mimeLow.includes('mp3') || mimeLow.includes('ogg') || mimeLow.includes('mpeg');
    const wavUrl = isWavOrEncoded
      ? URL.createObjectURL(new Blob([_base64ToArrayBuffer(b64)], { type: mimeType || 'audio/wav' }))
      : _pcm16Base64ToWavUrl(b64, 24000);

    // 1. Try unlocked Web Audio API first (bypasses async HTML5 Audio autoplay restrictions after network fetch)
    const ctx = _getAudioContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const wavResp = await fetch(wavUrl);
        const wavBuf = await wavResp.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(wavBuf);
        if (myToken !== _speechToken) {
          URL.revokeObjectURL(wavUrl);
          return false;
        }
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        _activeBufferSource = source;
        _activeAudioUrl = wavUrl;
        source.onended = () => {
          if (_activeBufferSource === source) _activeBufferSource = null;
          if (_activeAudioUrl === wavUrl) {
            try { URL.revokeObjectURL(wavUrl); } catch (_e) {}
            _activeAudioUrl = null;
          }
          if (myToken === _speechToken && onEnd) onEnd();
        };
        source.start(0);
        return true;
      } catch (_webAudioErr) {
        // Fall through to HTML5 Audio element below
      }
    }

    // 2. HTML5 Audio element fallback
    if (myToken !== _speechToken) {
      URL.revokeObjectURL(wavUrl);
      return false;
    }
    _activeAudioUrl = wavUrl;
    _activeAudio = new Audio(wavUrl);
    _activeAudio.onended = () => {
      if (_activeAudioUrl === wavUrl) {
        try { URL.revokeObjectURL(wavUrl); } catch (_e) {}
        _activeAudioUrl = null;
      }
      if (myToken === _speechToken && onEnd) onEnd();
    };
    _activeAudio.onerror = () => {
      if (_activeAudioUrl === wavUrl) {
        try { URL.revokeObjectURL(wavUrl); } catch (_e) {}
        _activeAudioUrl = null;
      }
    };
    await _activeAudio.play();
    return true;
  }

  async function speakText(text, { onEnd = null, voiceName = 'Kore', rateHint = 'energetic, encouraging personal trainer' } = {}) {
    const clean = _normalizeTextForSpeech(text);
    if (!clean) return;
    stopSpeech();
    const myToken = _speechToken;

    const fallbackSpeak = () => {
      if (myToken !== _speechToken) return;
      _speakChunkedWithBrowserTts(clean, myToken, onEnd);
    };

    const apiKey = getApiKey();
    if (!apiKey) {
      fallbackSpeak();
      return;
    }

    // Gemini 3.8 TTS treats text as a verbatim transcript (do NOT embed stage directions inside text, or they get spoken aloud)
    const ttsModels = [MODELS.TTS, MODELS.TTS_FALLBACK, MODELS.TTS_LEGACY];

    for (const modelId of ttsModels) {
      if (myToken !== _speechToken) return;
      const controller = new AbortController();
      // 22s timeout so multi-sentence Coach's Take paragraphs finish synthesizing without premature abort
      const timer = setTimeout(() => controller.abort(), 22000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const isGemini38 = modelId.startsWith('gemini-3.8');
        const payload = isGemini38
          ? {
              contents: [{
                role: 'user',
                parts: [{
                  text: clean,
                  speechMetadata: {
                    style: `Encouraging, natural personal trainer (${rateHint}) with warm human cadence and clear pauses at punctuation`
                  }
                }]
              }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
              }
            }
          : {
              contents: [{
                parts: [{
                  text: `Speak like an encouraging personal trainer (${rateHint}): ${clean}`
                }]
              }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
              }
            };

        const res = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        clearTimeout(timer);
        if (myToken !== _speechToken) return;

        if (res.ok) {
          const data = await res.json();
          const audioPart = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData && p.inlineData.data);
          if (audioPart) {
            const played = await _playAudioPartViaWebAudioOrHtml(
              audioPart.inlineData.data,
              audioPart.inlineData.mimeType,
              myToken,
              onEnd
            );
            if (played) return;
          }
        } else {
          console.warn(`Gemini TTS (${modelId}) HTTP ${res.status}`);
          // Try next fallback model on 400 (schema/model mismatch) or 404 (not found)
          if (res.status !== 400 && res.status !== 404) {
            break;
          }
        }
      } catch (err) {
        clearTimeout(timer);
        if (myToken !== _speechToken) return;
        console.warn(`Gemini TTS (${modelId}) fetch error:`, err && err.name ? err.name : err);
      }
    }

    fallbackSpeak();
  }

  function stopDictation(triggerFinish = false) {
    if (typeof _activeSpeechStopFn === 'function') {
      const fn = _activeSpeechStopFn;
      _activeSpeechStopFn = null;
      fn(triggerFinish);
    } else if (_activeSpeechRec) {
      try { _activeSpeechRec.stop(); } catch (_e) {}
      _activeSpeechRec = null;
    }
  }

  function startDictation({
    onResult,
    onStateChange,
    onAutoFinish,
    onError,
    initialText = '',
    silenceMs = DEFAULT_SILENCE_MS
  }) {
    const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (onError) onError('Speech recognition unavailable in this browser.');
      return false;
    }
    if (_activeSpeechRec || _activeSpeechStopFn) {
      stopDictation(true);
      return false;
    }

    try {
      const rec = new SpeechRec();
      _activeSpeechRec = rec;
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true;

      let listening = true;
      let silenceTimer = null;
      const prefix = String(initialText || '').trim();
      let committedText = prefix ? prefix + ' ' : '';
      let latestFullTranscript = prefix;

      const finalizeAndStop = (shouldTriggerFinish) => {
        if (!listening) return;
        listening = false;
        if (silenceTimer) {
          clearTimeout(silenceTimer);
          silenceTimer = null;
        }
        _activeSpeechRec = null;
        _activeSpeechStopFn = null;
        try { rec.stop(); } catch (_e) {}
        if (onStateChange) onStateChange(false);
        if (shouldTriggerFinish && onAutoFinish) {
          onAutoFinish(latestFullTranscript.trim());
        }
      };

      _activeSpeechStopFn = finalizeAndStop;

      const resetSilenceTimer = () => {
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => {
          finalizeAndStop(true);
        }, Math.max(500, Number(silenceMs) || DEFAULT_SILENCE_MS));
      };

      if (onStateChange) onStateChange(true);

      rec.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const piece = ev.results[i][0].transcript || '';
          if (ev.results[i].isFinal) {
            committedText += piece.trim() + ' ';
          } else {
            interim += piece;
          }
        }
        latestFullTranscript = (committedText + interim).replace(/\s+/g, ' ').trim();
        if (onResult) onResult(latestFullTranscript);
        if (listening) resetSilenceTimer();
      };

      rec.onend = () => {
        if (listening) {
          try {
            rec.start();
          } catch (_e) {
            finalizeAndStop(true);
          }
        }
      };

      rec.onerror = (ev) => {
        const errCode = ev && ev.error ? ev.error : '';
        if (errCode === 'no-speech' && listening) {
          return;
        }
        finalizeAndStop(false);
        if (onError && errCode && errCode !== 'aborted') {
          onError(errCode);
        }
      };

      rec.start();
      resetSilenceTimer();
      return true;
    } catch (_e) {
      _activeSpeechRec = null;
      _activeSpeechStopFn = null;
      if (onStateChange) onStateChange(false);
      return false;
    }
  }

  global.BasementAI = {
    GEMINI_KEY_STORAGE,
    MODELS,
    getApiKey,
    setApiKey,
    hasApiKey,
    generateText,
    pingTest,
    generateImage,
    compressDataUrlToJpeg,
    DEFAULT_SILENCE_MS,
    speakText,
    stopSpeech,
    unlockAudio,
    startDictation,
    stopDictation
  };
})(window);
