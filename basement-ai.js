// Basement Lab · Shared AI, Live Model Auto-Discovery, Fallback Chains, Voice & TTS Helper (basement-ai.js)
(function (global) {
  'use strict';

  const GEMINI_KEY_STORAGE = 'basement_gemini_api_key';
  const MODEL_DISCOVERY_CACHE_KEY = 'basement_gemini_discovered_models_v1';
  const MODEL_DISCOVERY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
  const VOICE_ROSTER = ['Zephyr', 'Charon', 'Laomedeia', 'Sadachbia'];

  // Static fallback defaults used only when offline or before /v1beta/models responds
  const DEFAULT_MODELS = {
    TEXT: 'gemini-3.8-flash',
    TEXT_FALLBACK: 'gemini-3.5-flash-lite',
    TTS: 'gemini-3.8-flash-lite-tts',
    TTS_FALLBACK: 'gemini-3.8-flash-tts',
    TTS_LEGACY: 'gemini-2.5-flash-preview-tts',
    IMAGE: 'gemini-3.1-flash-lite-image',
    IMAGE_FALLBACK: 'gemini-3.1-flash-image'
  };

  let _discoveredCache = null;
  let _discoveryInFlight = null;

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
      const local = (global.localStorage.getItem(GEMINI_KEY_STORAGE) || global.localStorage.getItem('gemini_api_key') || '').trim();
      if (local) return local;
      if (global.parent && global.parent !== global && global.parent.localStorage) {
        return (global.parent.localStorage.getItem(GEMINI_KEY_STORAGE) || global.parent.localStorage.getItem('gemini_api_key') || '').trim();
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
        global.localStorage.removeItem(MODEL_DISCOVERY_CACHE_KEY);
        _discoveredCache = null;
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

  function _readDiscoveryCache() {
    if (_discoveredCache && (Date.now() - _discoveredCache.fetchedAt) < MODEL_DISCOVERY_TTL_MS) {
      return _discoveredCache;
    }
    try {
      const raw = global.localStorage.getItem(MODEL_DISCOVERY_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.fetchedAt && (Date.now() - parsed.fetchedAt) < MODEL_DISCOVERY_TTL_MS) {
          _discoveredCache = parsed;
          return parsed;
        }
      }
    } catch (_e) {}
    return null;
  }

  function _parseModelVersionScore(id) {
    // Rank newest Gemini major.minor versions higher (e.g., gemini-4-hydrogen > gemini-3.8-flash > gemini-3.5-flash-lite)
    const m = String(id || '').match(/^gemini-(\d+)(?:\.(\d+))?/i);
    if (!m) return 0;
    const major = parseInt(m[1], 10) || 0;
    const minor = m[2] != null ? parseInt(m[2], 10) : 0;
    let score = major * 1000 + minor * 10;
    const low = id.toLowerCase();
    // Prefer stable GA models over preview/exp unless no GA exists
    if (!/preview|exp|experimental/.test(low)) score += 5;
    // Within Flash family, prefer Flash / Hydrogen / Argon over ultra-heavy Pro/Carbon for fast interactive coaching
    if (/hydrogen|flash(?!-lite)/.test(low)) score += 3;
    else if (/flash-lite/.test(low)) score += 2;
    else if (/argon/.test(low)) score += 1;
    return score;
  }

  function _rankDiscoveredModels(apiModelsList) {
    const valid = (Array.isArray(apiModelsList) ? apiModelsList : []).filter((m) => {
      if (!m || !m.name) return false;
      const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (!methods.includes('generateContent')) return false;
      const id = String(m.name).replace(/^models\//, '').toLowerCase();
      const desc = String(m.description || '').toLowerCase();
      if (!id.startsWith('gemini-')) return false;
      // Exclude deprecated, retired, legacy 1.x/2.0/2.5 text models, embedding, or robotics/computer-use models
      if (/deprecated|discontinued|retired|shut down/.test(desc)) return false;
      if (/^gemini-(1\.|2\.0|2\.5-(pro|flash)$)/.test(id)) return false;
      if (/embedding|aqa|imagen|veo|lyria|robotics|computer-use|live/.test(id)) return false;
      return true;
    }).map((m) => {
      const id = String(m.name).replace(/^models\//, '');
      return {
        id,
        score: _parseModelVersionScore(id)
      };
    });

    const ttsCandidates = valid
      .filter((x) => /tts/i.test(x.id))
      .sort((a, b) => {
        // Prefer flash-lite-tts first for low latency, then highest version
        const aLite = /lite/i.test(a.id) ? 2 : 0;
        const bLite = /lite/i.test(b.id) ? 2 : 0;
        return (b.score + bLite) - (a.score + aLite);
      })
      .map((x) => x.id);

    const imageCandidates = valid
      .filter((x) => /image/i.test(x.id))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);

    const textCandidates = valid
      .filter((x) => !/tts|image|audio/i.test(x.id) && (/flash|hydrogen|argon/i.test(x.id)))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);

    return {
      text: [...new Set([...textCandidates, DEFAULT_MODELS.TEXT, DEFAULT_MODELS.TEXT_FALLBACK])].slice(0, 4),
      tts: [...new Set([...ttsCandidates, DEFAULT_MODELS.TTS, DEFAULT_MODELS.TTS_FALLBACK, DEFAULT_MODELS.TTS_LEGACY])].slice(0, 4),
      image: [...new Set([...imageCandidates, DEFAULT_MODELS.IMAGE, DEFAULT_MODELS.IMAGE_FALLBACK])].slice(0, 4)
    };
  }

  async function discoverLiveModels(forceRefresh = false) {
    if (!forceRefresh) {
      const cached = _readDiscoveryCache();
      if (cached) return cached;
    }
    const apiKey = getApiKey();
    if (!apiKey) {
      return {
        fetchedAt: 0,
        source: 'static_defaults',
        text: [DEFAULT_MODELS.TEXT, DEFAULT_MODELS.TEXT_FALLBACK],
        tts: [DEFAULT_MODELS.TTS, DEFAULT_MODELS.TTS_FALLBACK, DEFAULT_MODELS.TTS_LEGACY],
        image: [DEFAULT_MODELS.IMAGE, DEFAULT_MODELS.IMAGE_FALLBACK]
      };
    }
    if (_discoveryInFlight) return _discoveryInFlight;

    _discoveryInFlight = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`, {
          method: 'GET',
          signal: controller.signal
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          const ranked = _rankDiscoveredModels(data.models || []);
          const payload = {
            fetchedAt: Date.now(),
            source: 'live_api_discovery',
            ...ranked
          };
          _discoveredCache = payload;
          try {
            global.localStorage.setItem(MODEL_DISCOVERY_CACHE_KEY, JSON.stringify(payload));
          } catch (_e) {}
          return payload;
        }
      } catch (_e) {
        clearTimeout(timer);
      } finally {
        _discoveryInFlight = null;
      }
      return {
        fetchedAt: 0,
        source: 'static_defaults',
        text: [DEFAULT_MODELS.TEXT, DEFAULT_MODELS.TEXT_FALLBACK],
        tts: [DEFAULT_MODELS.TTS, DEFAULT_MODELS.TTS_FALLBACK, DEFAULT_MODELS.TTS_LEGACY],
        image: [DEFAULT_MODELS.IMAGE, DEFAULT_MODELS.IMAGE_FALLBACK]
      };
    })();

    return _discoveryInFlight;
  }

  function getActiveModels() {
    const cached = _readDiscoveryCache();
    if (cached) {
      return {
        TEXT: cached.text[0] || DEFAULT_MODELS.TEXT,
        TEXT_FALLBACK: cached.text[1] || DEFAULT_MODELS.TEXT_FALLBACK,
        TTS: cached.tts[0] || DEFAULT_MODELS.TTS,
        TTS_FALLBACK: cached.tts[1] || DEFAULT_MODELS.TTS_FALLBACK,
        IMAGE: cached.image[0] || DEFAULT_MODELS.IMAGE,
        IMAGE_FALLBACK: cached.image[1] || DEFAULT_MODELS.IMAGE_FALLBACK,
        source: cached.source
      };
    }
    return { ...DEFAULT_MODELS, source: 'static_defaults' };
  }

  async function _callGenerateContentWithFallback(capabilityKey, body, timeoutMs) {
    const apiKey = getApiKey();
    if (!apiKey) return { ok: false, reason: 'missing_api_key', status: 0, model: '', data: null };

    let discovered = await discoverLiveModels(false);
    let modelCandidates = discovered[capabilityKey] || [DEFAULT_MODELS.TEXT, DEFAULT_MODELS.TEXT_FALLBACK];

    let lastFailure = { ok: false, reason: 'network_error', status: 0, model: '', data: null };
    let retriedDiscovery = false;

    for (let attempt = 0; attempt < 2; attempt++) {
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
          if (res.status !== 404 && res.status !== 400) {
            return lastFailure;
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

      // If cached models returned 404/400, force-refresh live model discovery once and retry
      if (!retriedDiscovery && (lastFailure.status === 404 || lastFailure.status === 400)) {
        retriedDiscovery = true;
        discovered = await discoverLiveModels(true);
        modelCandidates = discovered[capabilityKey] || modelCandidates;
      } else {
        break;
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
    const res = await _callGenerateContentWithFallback('text', body, timeoutMs);
    if (!res.ok) {
      return { ok: false, reason: res.reason, status: res.status, model: res.model, text: '' };
    }
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    return { ok: Boolean(text), reason: text ? 'ok' : 'empty_response', status: res.status, model: res.model, text };
  }

  async function pingTest() {
    const discovered = await discoverLiveModels(true);
    const res = await generateText({
      prompt: 'Reply with the single word OK.',
      timeoutMs: 8000
    });
    return {
      ...res,
      discovered
    };
  }

  async function generateImage({ prompt, timeoutMs = 25000 }) {
    const body = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] }
    };
    const res = await _callGenerateContentWithFallback('image', body, timeoutMs);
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
      // No periods or decimals: the browser voice would pause at each one
      .replace(/\bR\.P\.E\.|\bRPE\b/g, 'R P E')
      .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2')
      .replace(/(\d+)\.0\b/g, '$1')
      .replace(/(\d+)\.(\d+)\b/g, '$1 point $2')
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
    const rawSentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
    const chunks = [];
    for (const sent of rawSentences) {
      const s = sent.trim();
      if (!s) continue;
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

      const isQuestion = phrase.endsWith('?');
      const isCaution = /^(caution|watch out|trap|warning)/i.test(phrase);
      utter.rate = isCaution ? 1.04 : 1.09;
      utter.pitch = isQuestion ? 1.03 : (isCaution ? 0.96 : 0.98);

      const pauseAfterMs = /[.!?]$/.test(phrase) ? 160 : 95;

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
        source.playbackRate.value = 1.03;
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
      } catch (_webAudioErr) {}
    }

    if (myToken !== _speechToken) {
      URL.revokeObjectURL(wavUrl);
      return false;
    }
    _activeAudioUrl = wavUrl;
    _activeAudio = new Audio(wavUrl);
    _activeAudio.playbackRate = 1.03;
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

  function _getLocalTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function resolvePreferredCoachVoice(explicitVoice = null) {
    if (explicitVoice) return explicitVoice;
    let pref = null;
    try {
      const rawCtx = global.localStorage.getItem('basement_coach_context');
      if (rawCtx) {
        const parsed = JSON.parse(rawCtx);
        if (parsed && parsed.coachVoicePreference && typeof parsed.coachVoicePreference === 'object') {
          pref = parsed.coachVoicePreference;
        }
      }
    } catch (_e) {}

    const activePool = (pref && Array.isArray(pref.voices) && pref.voices.length > 0)
      ? pref.voices.filter((v) => VOICE_ROSTER.includes(v))
      : VOICE_ROSTER;
    const pool = activePool.length > 0 ? activePool : VOICE_ROSTER;
    const mode = (pref && pref.mode) || 'rotate_daily';

    if (mode === 'fixed') {
      const chosen = pref && pref.fixedVoice ? pref.fixedVoice : pool[0];
      return VOICE_ROSTER.includes(chosen) ? chosen : pool[0];
    }

    // Default: deterministic daily rotation across enabled voices based on epoch day number
    const todayParts = _getLocalTodayStr().split('-').map(Number);
    const epochDays = Math.floor(Date.UTC(todayParts[0], (todayParts[1] || 1) - 1, todayParts[2] || 1) / 86400000);
    return pool[Math.abs(epochDays) % pool.length];
  }

  // Gemini audio already generated this session, so repeats are instant and free
  const _speechAudioCache = new Map();
  const SPEECH_CACHE_MAX = 24;

  // One Gemini request for one stretch of text. Returns an inlineData part, or null to use the browser voice.
  async function _fetchGeminiSpeech(clean, voiceName, rateHint, isCurrent) {
    const cacheKey = `${voiceName}|${rateHint}|${clean}`;
    if (_speechAudioCache.has(cacheKey)) return _speechAudioCache.get(cacheKey);
    const apiKey = getApiKey();
    if (!apiKey) return null;

    const discovered = await discoverLiveModels(false);
    const ttsModels = discovered.tts || [DEFAULT_MODELS.TTS, DEFAULT_MODELS.TTS_FALLBACK, DEFAULT_MODELS.TTS_LEGACY];
    // Longer scripts take longer to generate
    const timeoutMs = Math.min(40000, 22000 + Math.max(0, clean.length - 200) * 45);

    for (const modelId of ttsModels) {
      if (!isCurrent()) return null;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const isLegacy25 = modelId.startsWith('gemini-2.5');
        const payload = !isLegacy25
          ? {
              contents: [{
                role: 'user',
                parts: [{
                  text: clean,
                  speechMetadata: {
                    style: `Grounded, confident, straightforward athletic strength coach (${rateHint}). Speak at a natural, steady 1.05x conversational gym-floor pace—clear, direct, and matter-of-fact with brief pauses at punctuation and zero theatrical drama.`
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
                  text: `Speak as a grounded, confident athletic strength coach at a steady, natural 1.05x conversational pace (${rateHint}): ${clean}`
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
        if (res.ok) {
          const data = await res.json();
          const audioPart = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData && p.inlineData.data);
          if (audioPart) {
            if (_speechAudioCache.size >= SPEECH_CACHE_MAX) _speechAudioCache.delete(_speechAudioCache.keys().next().value);
            _speechAudioCache.set(cacheKey, audioPart.inlineData);
            return audioPart.inlineData;
          }
        } else {
          console.warn(`Gemini TTS (${modelId}) HTTP ${res.status}`);
          if (res.status !== 400 && res.status !== 404) break;
        }
      } catch (err) {
        if (!isCurrent()) return null;
        console.warn(`Gemini TTS (${modelId}) fetch error:`, err && err.name ? err.name : err);
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  }

  // text: a string, or an array of parts spoken in order. Later parts are requested while the
  // first one plays, so a long script starts as quickly as a short one.
  async function speakText(text, { onEnd = null, voiceName = null, rateHint = 'grounded, confident athletic strength coach' } = {}) {
    const resolvedVoice = resolvePreferredCoachVoice(voiceName);
    const parts = (Array.isArray(text) ? text : [text]).map(_normalizeTextForSpeech).filter(Boolean);
    if (!parts.length) return;
    stopSpeech();
    const myToken = _speechToken;
    const isCurrent = () => myToken === _speechToken;
    const audio = getApiKey() ? parts.map((p) => _fetchGeminiSpeech(p, resolvedVoice, rateHint, isCurrent).catch(() => null)) : [];

    const speakFrom = async (i) => {
      if (!isCurrent()) return;
      if (i >= parts.length) {
        if (onEnd) onEnd();
        return;
      }
      const clip = await audio[i];
      if (!isCurrent()) return;
      if (clip) {
        try {
          const played = await _playAudioPartViaWebAudioOrHtml(clip.data, clip.mimeType, myToken, () => speakFrom(i + 1));
          if (played) return;
        } catch (err) {
          console.warn('Coach audio playback failed:', err && err.name ? err.name : err);
        }
        if (!isCurrent()) return;
      }
      _speakChunkedWithBrowserTts(parts.slice(i).join(' '), myToken, onEnd);
    };
    await speakFrom(0);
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

  // Kick off background model discovery on load if API key is already present
  if (hasApiKey()) {
    discoverLiveModels(false).catch(() => {});
  }

  global.BasementAI = {
    GEMINI_KEY_STORAGE,
    MODEL_DISCOVERY_CACHE_KEY,
    DEFAULT_MODELS,
    get MODELS() {
      return getActiveModels();
    },
    getApiKey,
    setApiKey,
    hasApiKey,
    discoverLiveModels,
    getActiveModels,
    generateText,
    pingTest,
    generateImage,
    compressDataUrlToJpeg,
    DEFAULT_SILENCE_MS,
    VOICE_ROSTER,
    resolvePreferredCoachVoice,
    speakText,
    stopSpeech,
    unlockAudio,
    startDictation,
    stopDictation
  };
})(window);
