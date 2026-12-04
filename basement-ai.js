// Basement Lab · Shared AI, Gemini API Key, Model Fallback Chains, Voice & TTS Helper (basement-ai.js)
(function (global) {
  'use strict';

  const GEMINI_KEY_STORAGE = 'basement_gemini_api_key';
  const MODELS = {
    TEXT: 'gemini-3-flash-preview',
    TEXT_FALLBACK: 'gemini-2.5-flash',
    TTS: 'gemini-2.5-flash-preview-tts',
    IMAGE: 'gemini-3.1-flash-image',
    IMAGE_FALLBACK: 'gemini-2.5-flash-image'
  };

  const DEFAULT_SILENCE_MS = 3000;
  let _activeAudio = null;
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

    const preferredPatterns = [
      /natural/i,
      /online/i,
      /google us english/i,
      /microsoft aria/i,
      /microsoft jenny/i,
      /microsoft guy/i,
      /samantha/i,
      /daniel/i,
      /google uk english/i
    ];

    for (const pat of preferredPatterns) {
      const match = pool.find((v) => pat.test(v.name || ''));
      if (match) {
        _cachedNaturalVoice = match;
        return match;
      }
    }
    _cachedNaturalVoice = pool[0] || null;
    return _cachedNaturalVoice;
  }

  if ('speechSynthesis' in global) {
    _pickBestNaturalVoice();
    try {
      global.speechSynthesis.onvoiceschanged = () => { _pickBestNaturalVoice(); };
    } catch (_e) {}
  }

  function unlockAudio() {
    try {
      if ('speechSynthesis' in global) {
        _pickBestNaturalVoice();
        const primer = new SpeechSynthesisUtterance('');
        primer.volume = 0;
        global.speechSynthesis.speak(primer);
      }
    } catch (_e) {}
  }

  function stopSpeech() {
    if (_activeAudio) {
      try { _activeAudio.pause(); } catch (_e) {}
      _activeAudio = null;
    }
    if (global.speechSynthesis) {
      try { global.speechSynthesis.cancel(); } catch (_e) {}
    }
  }

  async function speakText(text, { onEnd = null, voiceName = 'Zephyr' } = {}) {
    const clean = String(text || '').replace(/[*#`_~]/g, '').trim();
    if (!clean) return;
    stopSpeech();

    const fallbackSpeak = () => {
      try {
        if ('speechSynthesis' in global) {
          const utter = new SpeechSynthesisUtterance(clean);
          const bestVoice = _pickBestNaturalVoice();
          if (bestVoice) utter.voice = bestVoice;
          utter.rate = 0.98;
          utter.pitch = 1.0;
          utter.onend = () => { if (onEnd) onEnd(); };
          utter.onerror = () => { if (onEnd) onEnd(); };
          global.speechSynthesis.speak(utter);
          return;
        }
      } catch (_e) {}
      if (onEnd) onEnd();
    };

    const apiKey = getApiKey();
    if (!apiKey) {
      fallbackSpeak();
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODELS.TTS}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Speak warmly, clearly, and naturally like a supportive personal trainer: ${clean}` }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
          }
        })
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64) {
          const wavUrl = _pcm16Base64ToWavUrl(b64, 24000);
          _activeAudio = new Audio(wavUrl);
          _activeAudio.onended = () => { if (onEnd) onEnd(); };
          _activeAudio.onerror = () => { if (onEnd) onEnd(); };
          await _activeAudio.play();
          return;
        }
      }
    } catch (_e) {}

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
