// Basement Lab Data Bus, Auth Gate, Unified Readiness Engine & Supabase Cloud Sync (basement-db.js)
// Enforces exact public table schemas & composite PKs:
// - strength_logs (user_id, id)
// - cardio_logs (user_id, id)
// - sauna_logs (user_id, id)
// - trainer_notes (user_id, id)
// - custom_catalog (owner_id, id)
// - user_state (user_id, key)
(function (global) {
  'use strict';

  const DEFAULT_SUPABASE_CONFIG = {
    url: 'https://flroxptovfxuzwpoyisf.supabase.co',
    anonKey: 'sb_publishable_tsAgCyDK0xMchdMW4lH8BA_rys4KouJ'
  };

  const STORAGE_KEYS = {
    COACH_CONTEXT: 'basement_coach_context',
    LOGS: 'basement_logs',
    CARDIO_LOGS: 'basement_cardio_logs',
    ACTIVITY_LOGS: 'basement_activity_logs',
    SAUNA_LOGS: 'basement_sauna_logs',
    CUSTOM_CATALOG: 'basement_custom_catalog',
    TRAINER_DIRECTIVES: 'basement_trainer_directives',
    TRAINER_NOTES: 'basement_trainer_notes',
    CORRELATION_CACHE: 'basement_ai_correlations_v1',
    TRAINER_REVIEWS: 'basement_trainer_reviews_v1'
  };

  const TOMBSTONE_KEY = 'basement_deleted_ids_v1';

  const DEFAULT_COACH_CONTEXT = {
    sex: null,
    birthDate: null,
    heightFeet: null,
    heightInches: null,
    weightLbs: null,
    readinessScore: 95,
    primaryGoal: {
      title: 'Strength & Conditioning',
      allocation: 100,
      focusArea: 'dynamic_strength',
      durationWeeks: 6,
      currentWeek: 1,
      startDate: null,
      weeklyTargetSets: 45,
      targetMuscleGroups: ['Lower', 'Upper Push', 'Upper Pull', 'Shoulders', 'Core'],
      primaryLifts: [],
      secondaryLifts: []
    },
    secondaryGoal: null,
    mesocyclePhase: 'Accumulation',
    dumbbellCapMode: 'tempo_pause',
    preferences: { favorites: [], banned: [] },
    exercisePreferences: { favorites: [], banned: [] },
    customCoachingVariables: [],
    sorenessMap: {},
    externalLifeLoads: [],
    activeTemporaryInjuries: [],
    tissueToleranceBaselines: {},
    chronicGuardrails: [],
    trainingPreferences: [],
    sleepHours: null,
    targetDurationMin: 25,
    targetDurationMax: 40,
    modalityPreferences: {
      targetDaysPerWeek: 5,
      maxConsecutiveLiftDays: null,
      preventBackToBackRuns: false,
      cardioOptions: ['treadmill', 'rower']
    },
    coachVoicePreference: {
      mode: 'rotate_daily',
      voices: ['Zephyr', 'Charon', 'Laomedeia', 'Sadachbia'],
      fixedVoice: 'Charon'
    },
    stepZeroPrimers: []
  };

  let _supabase = null;
  let _session = null;
  let _authReady = false;
  let _hydratePromise = null;
  let _hydratedUserId = null;
  const _authListeners = new Set();

  function _localTodayIso(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }


  function syncGoalBlockWeek(ctxObj, strengthLogsArr, cardioLogsArr, saunaLogsArr, activityLogsArr, todayIsoOverride) {
    const ctx = ctxObj || readJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT);
    if (!ctx || !ctx.primaryGoal || typeof ctx.primaryGoal !== 'object') {
      return { changed: false, ctx };
    }
    const todayIso = todayIsoOverride || _localTodayIso(0);
    const g = ctx.primaryGoal;
    const maxW = Math.max(1, Number(g.durationWeeks) || 6);
    let changed = false;

    const wLogs = Array.isArray(strengthLogsArr) ? strengthLogsArr : readJson(STORAGE_KEYS.LOGS, []);
    const cLogs = Array.isArray(cardioLogsArr) ? cardioLogsArr : readJson(STORAGE_KEYS.CARDIO_LOGS, []);
    const sLogs = Array.isArray(saunaLogsArr) ? saunaLogsArr : readJson(STORAGE_KEYS.SAUNA_LOGS, []);
    const aLogs = Array.isArray(activityLogsArr) ? activityLogsArr : readJson(STORAGE_KEYS.ACTIVITY_LOGS, []);

    const allDates = [...wLogs, ...cLogs, ...sLogs, ...aLogs]
      .map((item) => (item && typeof item.date === 'string' ? item.date.slice(0, 10) : ''))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayIso)
      .sort();
    const earliestLogIso = allDates.length > 0 ? allDates[0] : null;

    const hasValidStart = typeof g.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.startDate) && !Number.isNaN(new Date(g.startDate + 'T12:00:00').getTime());
    const wasAutoStampedToday = hasValidStart && g.startDate === todayIso && !g.explicitStart && Number(g.currentWeek || 1) === 1 && earliestLogIso && earliestLogIso < todayIso;

    if (!hasValidStart || wasAutoStampedToday) {
      const resolvedStart = earliestLogIso || todayIso;
      if (g.startDate !== resolvedStart) {
        g.startDate = resolvedStart;
        changed = true;
      }
    }

    const startMs = new Date(g.startDate + 'T12:00:00').getTime();
    const refMs = new Date(todayIso + 'T12:00:00').getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(refMs)) {
      const elapsedWeeks = Math.max(1, Math.floor((refMs - startMs) / (7 * 86400000)) + 1);
      const nextWeek = Math.max(1, Math.min(maxW, elapsedWeeks));
      if (Number(g.currentWeek) !== nextWeek) {
        g.currentWeek = nextWeek;
        changed = true;
      }
    }

    return { changed, ctx };
  }

  function computeAthleteBiometrics(ctxObj, todayIsoOverride) {
    const ctx = ctxObj || readJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT);
    const todayStr = todayIsoOverride || _localTodayIso(0);
    const rawSex = String(ctx.sex || '').trim().toLowerCase();
    const sex = (rawSex === 'female' || rawSex === 'f' || rawSex === 'woman')
      ? 'female'
      : ((rawSex === 'male' || rawSex === 'm' || rawSex === 'man') ? 'male' : null);

    let age = null;
    if (ctx.birthDate) {
      const dob = new Date(String(ctx.birthDate) + 'T12:00:00');
      const ref = new Date(todayStr + 'T12:00:00');
      if (!Number.isNaN(dob.getTime()) && !Number.isNaN(ref.getTime())) {
        let yrs = ref.getFullYear() - dob.getFullYear();
        const m = ref.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && ref.getDate() < dob.getDate())) yrs--;
        if (yrs > 0 && yrs < 115) age = yrs;
      }
    }

    const weightLbs = Number(ctx.weightLbs) > 0 ? Number(ctx.weightLbs) : null;
    const heightFeet = Number(ctx.heightFeet) > 0 ? Number(ctx.heightFeet) : null;
    const heightInches = ctx.heightInches != null ? Math.max(0, Math.min(11, Number(ctx.heightInches) || 0)) : 0;
    const totalInches = heightFeet ? (heightFeet * 12 + heightInches) : null;
    const bmi = (weightLbs && totalInches) ? Number(((weightLbs / (totalInches * totalInches)) * 703).toFixed(1)) : null;

    let ageTier = 'adult';
    let recoveryMultiplier = 1.0;
    const longevityNotes = [];
    if (age != null) {
      if (age >= 60) {
        ageTier = 'masters_60_plus';
        recoveryMultiplier = 0.85;
        longevityNotes.push('60+ masters recovery: prioritize joint-friendly angles, 60s+ rest, and strict tendon warm-ups');
      } else if (age >= 40) {
        ageTier = 'masters_40_plus';
        recoveryMultiplier = 0.92;
        longevityNotes.push('40+ longevity guard: tendons recover slower than muscle—enforce 3s controlled eccentrics, thorough Step 0 warm-up, and avoid grinding at RPE 9.5+');
      }
    }
    if (sex === 'female') {
      longevityNotes.push('Female physiology: typically higher fatigue resistance across circuit rounds with slightly lower absolute upper-body starting loads; prioritize hip/glute stability and bone-loading strength');
    } else if (sex === 'male') {
      longevityNotes.push('Male physiology: higher absolute upper-body torque capacity—guard rotator cuff and lower-back shear on heavy dumbbell compounds');
    }
    if (weightLbs && weightLbs >= 210) {
      longevityNotes.push(`Higher bodyweight (${weightLbs} lb): higher ground-reaction impact on running/plyometrics—protect calves, shins, and knees`);
    }

    const parts = [];
    if (age != null) parts.push(`${age}yo`);
    if (sex) parts.push(sex);
    if (heightFeet) parts.push(`${heightFeet}'${heightInches}"`);
    if (weightLbs) parts.push(`${weightLbs} lb`);
    const descriptor = parts.length > 0 ? parts.join(', ') : 'home-gym athlete';

    return {
      sex,
      age,
      weightLbs,
      heightFeet,
      heightInches,
      totalInches,
      bmi,
      ageTier,
      recoveryMultiplier,
      longevityNotes,
      descriptor
    };
  }

  function normalizeProfileSignalItem(item, category = 'life_load', idx = 0) {
    if (!item) return null;
    if (typeof item === 'string') {
      const clean = item.trim();
      if (!clean) return null;
      return inferProfileSignalLocally(clean, category, idx);
    }
    if (typeof item === 'object') {
      const rawNote = String(item.rawNote || item.raw || '').trim();
      const label = String(item.label || item.rule || item.name || rawNote || '').trim();
      if (!label) return null;
      const inferred = inferProfileSignalLocally(rawNote || label, category, idx);
      return {
        id: item.id || `${category}-${idx}-${label.slice(0, 10).replace(/\W+/g, '_')}`,
        label,
        signalSummary: String(item.signalSummary || inferred.signalSummary || '').trim(),
        regions: Array.isArray(item.regions) && item.regions.length ? item.regions : inferred.regions,
        loadLevel: item.loadLevel || inferred.loadLevel || 'moderate',
        fatigueWeight: typeof item.fatigueWeight === 'number' && !Number.isNaN(item.fatigueWeight) ? item.fatigueWeight : inferred.fatigueWeight,
        coachingRule: String(item.coachingRule || inferred.coachingRule || '').trim(),
        rawNote: rawNote && rawNote.toLowerCase() !== label.toLowerCase() ? rawNote : (item.rawNote || ''),
        active: item.active !== false
      };
    }
    return null;
  }

  function inferProfileSignalLocally(rawText, category = 'life_load', idx = 0) {
    const clean = String(rawText || '').trim();
    const low = clean.toLowerCase();
    const regions = [];
    if (/feet|foot|stand|standing|walk|errand|calf|calves|shin|ankle|plantar|heel/.test(low)) regions.push('calves', 'tibialis');
    if (/hip|glute|sit|sitting|desk|commute|drive/.test(low)) regions.push('quads', 'glutes');
    if (/back|lumbar|spine|yard|shovel|lift|carry|kid|toddler|chore/.test(low)) regions.push('core', 'hamstrings');
    if (/knee|squat|lunge|stair/.test(low)) regions.push('quads');
    if (/shoulder|rotator|overhead|press|reach/.test(low)) regions.push('side_delts', 'rear_delts');
    const uniqRegions = [...new Set(regions)];

    if (category === 'life_load') {
      let label = clean.length <= 42 ? clean : clean.slice(0, 39).trim() + '...';
      let signalSummary = 'Factors background daily physical fatigue into readiness & recovery';
      let loadLevel = 'moderate';
      let fatigueWeight = 3;
      let coachingRule = 'moderate_daily_load';

      if (/on (?:my |her |his )?feet|standing all day|running errands|errands|housewife|housework|chores|chasing kids|kids/.test(low)) {
        label = /errand|kid|chore|house/.test(low) ? 'On Feet All Day (Errands & Home)' : 'On Feet All Day (Standing Load)';
        signalSummary = 'High daily step/standing load · Prioritizes calf/shin prep & caps lower-body fatigue';
        loadLevel = 'high';
        fatigueWeight = 4;
        coachingRule = 'standing_lower_leg_fatigue';
      } else if (/desk|sit|sitting|office|computer|commute|drive/.test(low)) {
        label = /commute|drive/.test(low) ? 'Desk Job & Long Commute' : 'Sedentary Desk Job';
        signalSummary = 'Tight hip flexors & thoracic spine · Triggers Step 0 hip & upper-back openers';
        loadLevel = 'low';
        fatigueWeight = 1;
        coachingRule = 'desk_hip_thoracic_opener';
      } else if (/yard|labor|construction|manual|warehouse|heavy/.test(low)) {
        label = 'Heavy Physical Labor / Yard Work';
        signalSummary = 'High lumbar & grip fatigue · Protects lower back from heavy hinge overload';
        loadLevel = 'high';
        fatigueWeight = 5;
        coachingRule = 'protect_lumbar_heavy_labor';
      } else if (/stress|poor sleep|newborn|baby|travel/.test(low)) {
        label = /travel/.test(low) ? 'Travel & Schedule Disruption' : 'High Life Stress / Recovery Drain';
        signalSummary = 'Elevated CNS stress · Caps peak RPE & favors restorative pacing';
        loadLevel = 'high';
        fatigueWeight = 4;
        coachingRule = 'cns_stress_rpe_cap';
      }

      return {
        id: `life-${Date.now()}-${idx}`,
        label,
        signalSummary,
        regions: uniqRegions.length ? uniqRegions : ['core'],
        loadLevel,
        fatigueWeight,
        coachingRule,
        rawNote: clean.toLowerCase() !== label.toLowerCase() ? clean : '',
        active: true
      };
    }

    if (category === 'guardrail') {
      let label = clean.length <= 54 ? clean : clean.slice(0, 51).trim() + '...';
      let signalSummary = 'Enforces joint-safe exercise filtering & warm-up prep';
      let coachingRule = 'joint_protection';
      if (/shin|calf|calves|achilles|plantar|ankle/.test(low)) {
        if (clean.length > 54) label = 'Lower-Leg / Shin & Achilles Protection';
        signalSummary = 'Enforces 48h run spacing, ≤1.5% incline, & tibialis/hip stabilizer armor';
        coachingRule = 'lower_leg_running_armor';
      } else if (/back|lumbar|spine|sciatica/.test(low)) {
        if (clean.length > 54) label = 'Lower-Back Spine-Sparing Guardrail';
        signalSummary = 'Swaps heavy unsupported hinges/rows for chest-supported & glute-bridge options';
        coachingRule = 'lumbar_shear_protection';
      } else if (/knee|patella|meniscus/.test(low)) {
        if (clean.length > 54) label = 'Knee-Friendly Joint Guardrail';
        signalSummary = 'Limits deep forward knee shear & prioritizes glute/posterior-chain loading';
        coachingRule = 'knee_shear_protection';
      } else if (/shoulder|rotator|impingement|overhead/.test(low)) {
        if (clean.length > 54) label = 'Shoulder & Rotator Cuff Guardrail';
        signalSummary = 'Keeps presses in 30° scapular plane & prioritizes external rotation';
        coachingRule = 'shoulder_capsule_protection';
      }
      return {
        id: `guard-${Date.now()}-${idx}`,
        label,
        signalSummary,
        regions: uniqRegions.length ? uniqRegions : ['general'],
        loadLevel: 'moderate',
        fatigueWeight: 0,
        coachingRule,
        rawNote: clean.toLowerCase() !== label.toLowerCase() ? clean : '',
        active: true
      };
    }

    // preference
    let label = clean.length <= 54 ? clean : clean.slice(0, 51).trim() + '...';
    let signalSummary = 'Guides weekly modality rotation & circuit scheduling';
    let coachingRule = 'schedule_preference';
    if (/never.*3.*day|no.*3.*consecutive|not.*lift.*3|max.*2.*lift/.test(low)) {
      if (clean.length > 54) label = 'Max 2 Consecutive Lift Days';
      signalSummary = 'Auto-rotates to cardio/mobility after 2 straight lifting days';
      coachingRule = 'max_2_consecutive_lift_days';
    } else if (/never.*run.*2|no back-to-back run|not run two days|48h run/.test(low)) {
      if (clean.length > 54) label = 'No Back-to-Back Running Days';
      signalSummary = 'Requires ≥48h recovery between runs; offers Walk or Row on consecutive days';
      coachingRule = 'no_back_to_back_runs';
    } else if (/pilates|yoga/.test(low)) {
      if (clean.length > 54) label = 'Include Pilates / Yoga Sessions';
      signalSummary = 'Enables Pilates / Yoga modality pill & schedules core/mobility sessions';
      coachingRule = 'include_pilates_yoga';
    } else if (/circuit|round/.test(low)) {
      if (clean.length > 54) label = '3-Round Full-Circuit Format';
      signalSummary = 'Sequences 6–7 stations repeated across 3 rounds within target window';
      coachingRule = 'circuit_3_rounds';
    }
    return {
      id: `pref-${Date.now()}-${idx}`,
      label,
      signalSummary,
      regions: uniqRegions,
      loadLevel: 'low',
      fatigueWeight: 0,
      coachingRule,
      rawNote: clean.toLowerCase() !== label.toLowerCase() ? clean : '',
      active: true
    };
  }

  function extractLifeLoadTexts(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .map((item, idx) => normalizeProfileSignalItem(item, 'life_load', idx))
      .filter((x) => x && x.active !== false)
      .map((x) => `${x.label} (${x.signalSummary})`);
  }

  // Single unified /100 readiness calculation used across Module 1, Module 2, and Module 4
  function computeReadinessScore(ctxObj, strengthLogsArr, cardioLogsArr, saunaLogsArr, todayIsoOverride) {
    const todayIso = todayIsoOverride || _localTodayIso(0);
    const yesterdayIso = _localTodayIso(-1);
    const twoDaysAgoIso = _localTodayIso(-2);
    const ctx = ctxObj || {};
    const wLogs = Array.isArray(strengthLogsArr) ? strengthLogsArr : readJson(STORAGE_KEYS.LOGS, []);
    const cLogs = Array.isArray(cardioLogsArr) ? cardioLogsArr : readJson(STORAGE_KEYS.CARDIO_LOGS, []);
    const sLogs = Array.isArray(saunaLogsArr) ? saunaLogsArr : readJson(STORAGE_KEYS.SAUNA_LOGS, []);

    let score = 95;
    const sleepVal = ctx.sleepHours != null ? Number(ctx.sleepHours) : null;
    if (sleepVal !== null && !Number.isNaN(sleepVal) && sleepVal > 0 && sleepVal < 6.5) {
      score -= 12;
    }

    const activeInj = (Array.isArray(ctx.activeTemporaryInjuries) ? ctx.activeTemporaryInjuries : [])
      .filter((i) => i && i.active !== false && (!i.expiresAt || i.expiresAt >= todayIso));
    score -= 4 * activeInj.length;

    const lifeItems = (Array.isArray(ctx.externalLifeLoads) ? ctx.externalLifeLoads : [])
      .map((item, idx) => normalizeProfileSignalItem(item, 'life_load', idx))
      .filter((x) => x && x.active !== false);
    const lifePenalty = lifeItems.reduce((sum, x) => sum + (Number(x.fatigueWeight) || 3), 0);
    score -= Math.min(14, lifePenalty);

    Object.values(ctx.sorenessMap || {}).forEach((v) => {
      if (v === 1 || v === 'Tight') score -= 2;
      else if (v === 2 || v === 'Sore ⊘') score -= 5;
    });

    const todayW = wLogs.filter((l) => l.date === todayIso);
    const yestW = wLogs.filter((l) => l.date === yesterdayIso);
    const twoDaysW = wLogs.filter((l) => l.date === twoDaysAgoIso);
    const todayC = cLogs.filter((c) => c.date === todayIso);
    const yestC = cLogs.filter((c) => c.date === yesterdayIso);

    if (todayW.length > 0 || todayC.length > 0) score -= 6;
    if (yestW.length > 0 || yestC.length > 0) score -= 4;
    if ((yestW.length > 0 || yestC.length > 0) && (twoDaysW.length > 0 || cLogs.some((c) => c.date === twoDaysAgoIso))) {
      score -= 5;
    }

    const recent48 = [...todayW, ...yestW];
    if (recent48.length > 0) {
      const avgRpe = recent48.reduce((s, l) => s + (Number(l.rpe) || 8.0), 0) / recent48.length;
      if (avgRpe >= 8.8) score -= 4;
      else if (avgRpe >= 8.3) score -= 2;
    }

    if (sLogs.some((s) => s.date === yesterdayIso)) score += 2;
    return Math.max(45, Math.min(100, Math.round(score)));
  }

  function _resolveConfig() {
    if (global.BASEMENT_SUPABASE_CONFIG && global.BASEMENT_SUPABASE_CONFIG.url && global.BASEMENT_SUPABASE_CONFIG.anonKey) {
      return global.BASEMENT_SUPABASE_CONFIG;
    }
    try {
      if (global.parent && global.parent !== global && global.parent.BASEMENT_SUPABASE_CONFIG) {
        const pCfg = global.parent.BASEMENT_SUPABASE_CONFIG;
        if (pCfg.url && pCfg.anonKey) return pCfg;
      }
    } catch (_e) {}
    return DEFAULT_SUPABASE_CONFIG;
  }

  function getSupabaseClient() {
    if (_supabase) return _supabase;
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      const cfg = _resolveConfig();
      if (cfg.url && cfg.anonKey) {
        _supabase = global.supabase.createClient(cfg.url, cfg.anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
      }
    }
    return _supabase;
  }

  function _getParentSession() {
    try {
      if (global.parent && global.parent !== global && global.parent.BasementDB) {
        return global.parent.BasementDB.getSession();
      }
    } catch (_e) {}
    return null;
  }

  function getSession() {
    return _session || _getParentSession();
  }

  function getCurrentUser() {
    const s = getSession();
    return s && s.user ? s.user : null;
  }

  function isAuthenticated() {
    const u = getCurrentUser();
    return Boolean(u && u.id);
  }

  function isAuthReady() {
    return _authReady;
  }

  function onAuthStateChange(cb) {
    _authListeners.add(cb);
    return () => _authListeners.delete(cb);
  }

  function _emitAuth() {
    const snap = {
      session: getSession(),
      user: getCurrentUser(),
      authenticated: isAuthenticated(),
      authReady: _authReady
    };
    _authListeners.forEach((fn) => {
      try {
        fn(snap);
      } catch (e) {
        console.error('Auth listener error:', e);
      }
    });
  }

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return typeof fallback === 'function' ? fallback() : JSON.parse(JSON.stringify(fallback));
      return JSON.parse(raw);
    } catch (_e) {
      return typeof fallback === 'function' ? fallback() : JSON.parse(JSON.stringify(fallback));
    }
  }

  function writeJson(key, value) {
    const serialized = JSON.stringify(value);
    try {
      global.localStorage.setItem(key, serialized);
      return true;
    } catch (e) {
      console.warn('localStorage write error for', key, e);
      try {
        const currentUid = getCurrentUser() && getCurrentUser().id;
        Object.keys(global.localStorage).forEach((k) => {
          if (k.startsWith('basement_user_cache_') && (!currentUid || !k.endsWith(currentUid))) {
            global.localStorage.removeItem(k);
          }
        });
        global.localStorage.setItem(key, serialized);
        return true;
      } catch (_retryErr) {
        return false;
      }
    }
  }

  function _readTombstones() {
    return readJson(TOMBSTONE_KEY, {
      strength_logs: [],
      cardio_logs: [],
      activity_logs: [],
      sauna_logs: [],
      trainer_notes: []
    });
  }

  function _writeTombstones(obj) {
    writeJson(TOMBSTONE_KEY, obj);
  }

  function markRecordDeleted(tableName, id) {
    if (!tableName || !id) return;
    const map = _readTombstones();
    const list = Array.isArray(map[tableName]) ? map[tableName] : [];
    const strId = String(id);
    if (!list.includes(strId)) {
      list.push(strId);
      map[tableName] = list.slice(-500);
      _writeTombstones(map);
    }
  }

  function _clearTombstones(tableName, deletedIds) {
    if (!tableName || !Array.isArray(deletedIds) || deletedIds.length === 0) return;
    const dropSet = new Set(deletedIds.map(String));
    const map = _readTombstones();
    if (Array.isArray(map[tableName])) {
      map[tableName] = map[tableName].filter((id) => !dropSet.has(String(id)));
      _writeTombstones(map);
    }
  }

  function _userSnapshotKey(userId) {
    return `basement_user_cache_${userId}`;
  }

  function saveUserCacheSnapshot(userId) {
    if (!userId) return;
    const payload = {
      savedAt: new Date().toISOString(),
      coachContext: readJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT),
      logs: readJson(STORAGE_KEYS.LOGS, []),
      cardioLogs: readJson(STORAGE_KEYS.CARDIO_LOGS, []),
      activityLogs: readJson(STORAGE_KEYS.ACTIVITY_LOGS, []),
      saunaLogs: readJson(STORAGE_KEYS.SAUNA_LOGS, []),
      trainerDirectives: readJson(STORAGE_KEYS.TRAINER_DIRECTIVES, null),
      trainerNotes: readJson(STORAGE_KEYS.TRAINER_NOTES, []),
      correlationCache: readJson(STORAGE_KEYS.CORRELATION_CACHE, null),
      trainerReviews: readJson(STORAGE_KEYS.TRAINER_REVIEWS, null)
    };
    writeJson(_userSnapshotKey(userId), payload);
  }

  function restoreOrResetUserState(userId) {
    if (!userId) return;
    const snap = readJson(_userSnapshotKey(userId), null);
    if (snap && snap.coachContext) {
      writeJson(STORAGE_KEYS.COACH_CONTEXT, { ...DEFAULT_COACH_CONTEXT, ...snap.coachContext });
      writeJson(STORAGE_KEYS.LOGS, Array.isArray(snap.logs) ? snap.logs : []);
      writeJson(STORAGE_KEYS.CARDIO_LOGS, Array.isArray(snap.cardioLogs) ? snap.cardioLogs : []);
      writeJson(STORAGE_KEYS.ACTIVITY_LOGS, Array.isArray(snap.activityLogs) ? snap.activityLogs : []);
      writeJson(STORAGE_KEYS.SAUNA_LOGS, Array.isArray(snap.saunaLogs) ? snap.saunaLogs : []);
      writeJson(STORAGE_KEYS.TRAINER_DIRECTIVES, snap.trainerDirectives || null);
      writeJson(STORAGE_KEYS.TRAINER_NOTES, Array.isArray(snap.trainerNotes) ? snap.trainerNotes : []);
      writeJson(STORAGE_KEYS.CORRELATION_CACHE, snap.correlationCache || null);
      writeJson(STORAGE_KEYS.TRAINER_REVIEWS, snap.trainerReviews || null);
    } else {
      writeJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT);
      writeJson(STORAGE_KEYS.LOGS, []);
      writeJson(STORAGE_KEYS.CARDIO_LOGS, []);
      writeJson(STORAGE_KEYS.ACTIVITY_LOGS, []);
      writeJson(STORAGE_KEYS.SAUNA_LOGS, []);
      writeJson(STORAGE_KEYS.TRAINER_DIRECTIVES, null);
      writeJson(STORAGE_KEYS.TRAINER_NOTES, []);
      writeJson(STORAGE_KEYS.CORRELATION_CACHE, null);
      writeJson(STORAGE_KEYS.TRAINER_REVIEWS, null);
    }
  }

  function clearActiveUserLocalState() {
    [
      STORAGE_KEYS.COACH_CONTEXT,
      STORAGE_KEYS.LOGS,
      STORAGE_KEYS.CARDIO_LOGS,
      STORAGE_KEYS.ACTIVITY_LOGS,
      STORAGE_KEYS.SAUNA_LOGS,
      STORAGE_KEYS.TRAINER_DIRECTIVES,
      STORAGE_KEYS.TRAINER_NOTES,
      STORAGE_KEYS.CORRELATION_CACHE,
      STORAGE_KEYS.TRAINER_REVIEWS,
      'basement_active_circuit_progress',
      'basement_active_modified_circuit_v1',
      'basement_active_ai_circuit_v1',
      'basement_temp_injuries',
      TOMBSTONE_KEY
    ].forEach((k) => {
      try {
        global.localStorage.removeItem(k);
      } catch (_e) {}
    });
  }

  const PAGE_SIZE = 1000;

  async function _fetchRowsByUserId(client, tableName, userId) {
    const rows = [];
    try {
      // Supabase returns at most 1,000 rows per request, so read page by page
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await client
          .from(tableName)
          .select('*')
          .eq('user_id', userId)
          .order(tableName === 'user_state' ? 'key' : 'id')
          .range(from, from + PAGE_SIZE - 1);
        if (error) {
          console.warn(`${tableName} select error:`, error.message);
          return rows;
        }
        const page = Array.isArray(data) ? data : [];
        rows.push(...page);
        if (page.length < PAGE_SIZE) return rows;
      }
    } catch (e) {
      console.warn(`${tableName} fetch exception:`, e);
      return rows;
    }
  }

  function _normalizeStrengthRow(r) {
    if (!r) return null;
    const extra = r.extra && typeof r.extra === 'object' ? r.extra : {};
    return {
      ...extra,
      id: String(r.id),
      date: r.date,
      exercise: r.exercise,
      weight: r.weight != null ? Number(r.weight) : 0,
      bandLevel: r.band_level || extra.bandLevel || null,
      reps: r.reps != null ? Number(r.reps) : 10,
      rpe: r.rpe != null ? Number(r.rpe) : 8.0,
      durationSec: r.duration_sec != null ? Number(r.duration_sec) : (extra.durationSec ?? null),
      secPerRep: r.sec_per_rep != null ? Number(r.sec_per_rep) : (extra.secPerRep ?? null),
      selectionSource: extra.selectionSource || 'legacy',
      prescribedWeight: extra.prescribedWeight != null ? Number(extra.prescribedWeight) : null,
      prescribedReps: extra.prescribedReps != null ? Number(extra.prescribedReps) : null,
      prescribedRpe: extra.prescribedRpe != null ? Number(extra.prescribedRpe) : null,
      prescribedRestSec: extra.prescribedRestSec != null ? Number(extra.prescribedRestSec) : null
    };
  }

  function _normalizeActivityRow(r) {
    if (!r) return null;
    const extra = r.extra && typeof r.extra === 'object' ? r.extra : {};
    const normFn = global.BasementExercises && typeof global.BasementExercises.normalizeTo14Muscles === 'function'
      ? global.BasementExercises.normalizeTo14Muscles
      : (arr) => (Array.isArray(arr) ? arr : []);
    return {
      ...extra,
      id: String(r.id),
      date: r.date,
      label: r.label || extra.label || 'Activity',
      durationMin: r.duration_min != null ? Number(r.duration_min) : (r.duration != null ? Number(r.duration) : 30),
      perceivedRpe: r.perceived_rpe != null ? Number(r.perceived_rpe) : (r.rpe != null ? Number(r.rpe) : 7.0),
      extra: {
        ...extra,
        regions: normFn(extra.regions),
        impactLevel: extra.impactLevel || 'moderate',
        systemicLoad: extra.systemicLoad || 'moderate',
        injuryRiskFlags: Array.isArray(extra.injuryRiskFlags) ? extra.injuryRiskFlags : [],
        notes: extra.notes || ''
      }
    };
  }

  function _normalizeCardioRow(r) {
    if (!r) return null;
    const extra = r.extra && typeof r.extra === 'object' ? r.extra : {};
    return {
      ...extra,
      id: String(r.id),
      date: r.date,
      modality: r.modality,
      duration: r.duration != null ? Number(r.duration) : 30,
      distance: r.distance != null ? Number(r.distance) : null,
      incline: r.incline != null ? Number(r.incline) : 0,
      resistance: r.resistance != null ? Number(r.resistance) : null,
      meters: r.meters != null ? Number(r.meters) : null,
      rpe: r.rpe != null ? Number(r.rpe) : 7.5,
      selectionSource: extra.selectionSource || 'legacy',
      aiRecommendedModality: extra.aiRecommendedModality || null,
      prescribedModality: extra.prescribedModality || null,
      prescribedDuration: extra.prescribedDuration != null ? Number(extra.prescribedDuration) : null,
      prescribedDistance: extra.prescribedDistance != null ? Number(extra.prescribedDistance) : null,
      prescribedIncline: extra.prescribedIncline != null ? Number(extra.prescribedIncline) : null,
      prescribedResistance: extra.prescribedResistance != null ? Number(extra.prescribedResistance) : null,
      prescribedRpe: extra.prescribedRpe != null ? Number(extra.prescribedRpe) : null
    };
  }

  function _normalizeSaunaRow(r) {
    if (!r) return null;
    const extra = r.extra && typeof r.extra === 'object' ? r.extra : {};
    return {
      ...extra,
      id: String(r.id),
      date: r.date,
      duration: r.duration != null ? Number(r.duration) : 20,
      type: r.type || 'Traditional Dry Sauna',
      timing: r.timing || 'Post-Lift'
    };
  }

  function _normalizeTrainerNoteRow(r) {
    if (!r) return null;
    const extra = r.extra && typeof r.extra === 'object' ? r.extra : {};
    return {
      ...extra,
      id: String(r.id),
      date: r.date,
      phase: r.note_type || extra.phase || 'pre_workout',
      transcript: r.content || extra.transcript || '',
      time: extra.time || '',
      aiReply: extra.aiReply || ''
    };
  }

  function _mergeById(cloudList, localList, tombstoneIds = []) {
    const deletedSet = new Set((tombstoneIds || []).map(String));
    const map = new Map();
    cloudList.forEach((item) => {
      if (item && item.id && !deletedSet.has(String(item.id))) {
        map.set(String(item.id), item);
      }
    });
    if (Array.isArray(localList)) {
      localList.forEach((item) => {
        if (item && item.id && !deletedSet.has(String(item.id)) && !map.has(String(item.id))) {
          map.set(String(item.id), item);
        }
      });
    }
    return Array.from(map.values()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  async function hydrateUserFromCloud(userId, force = false) {
    const client = getSupabaseClient();
    if (!client || !userId) return;
    if (!force && _hydratedUserId === userId) return;
    if (_hydratePromise) {
      await _hydratePromise;
      if (!force && _hydratedUserId === userId) return;
    }

    _hydratePromise = (async () => {
      try {
        const tombstones = _readTombstones();

        try {
          const { data: cfgRow, error: cfgErr } = await client
            .from('app_config')
            .select('value')
            .eq('key', 'gemini_api_key')
            .maybeSingle();
          if (!cfgErr && cfgRow && cfgRow.value) {
            const cleanKey = String(cfgRow.value).trim();
            if (cleanKey) {
              global.localStorage.setItem('basement_gemini_api_key', cleanKey);
            }
          }
        } catch (_cfgE) {}

        const stateRows = await _fetchRowsByUserId(client, 'user_state', userId);
        const ctxRow = stateRows.find((r) => r.key === 'coach_context');
        if (ctxRow && ctxRow.value && typeof ctxRow.value === 'object') {
          const localCtx = readJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT);
          writeJson(STORAGE_KEYS.COACH_CONTEXT, { ...DEFAULT_COACH_CONTEXT, ...localCtx, ...ctxRow.value });
        }
        const dirRow = stateRows.find((r) => r.key === 'trainer_directives');
        if (dirRow && dirRow.value && typeof dirRow.value === 'object') {
          // Newest wins: a failed or unfinished upload must not be undone by the older cloud copy
          const localDir = readJson(STORAGE_KEYS.TRAINER_DIRECTIVES, null);
          const localTs = Date.parse(localDir?.updatedAt || '') || 0;
          const cloudTs = Date.parse(dirRow.value.updatedAt || dirRow.updated_at || '') || 0;
          if (localTs > cloudTs) syncTrainerDirectivesToCloud(localDir).catch(() => {});
          else writeJson(STORAGE_KEYS.TRAINER_DIRECTIVES, dirRow.value);
        }
        const corrRow = stateRows.find((r) => r.key === 'ai_correlations');
        if (corrRow && corrRow.value && typeof corrRow.value === 'object') {
          writeJson(STORAGE_KEYS.CORRELATION_CACHE, corrRow.value);
        }

        const revRow = stateRows.find((r) => r.key === 'trainer_reviews');
        if (revRow && revRow.value && typeof revRow.value === 'object') {
          // Newest wins, separately for each view
          const localRev = readJson(STORAGE_KEYS.TRAINER_REVIEWS, null) || {};
          const merged = { ...revRow.value };
          Object.keys(localRev).forEach((k) => {
            if (String(localRev[k]?.at || '') > String(merged[k]?.at || '')) merged[k] = localRev[k];
          });
          writeJson(STORAGE_KEYS.TRAINER_REVIEWS, merged);
        }

        const strengthRows = await _fetchRowsByUserId(client, 'strength_logs', userId);
        const cloudLogs = strengthRows.map(_normalizeStrengthRow).filter(Boolean);
        const localLogs = readJson(STORAGE_KEYS.LOGS, []);
        if (cloudLogs.length > 0 || (Array.isArray(localLogs) && localLogs.length > 0)) {
          writeJson(STORAGE_KEYS.LOGS, _mergeById(cloudLogs, localLogs, tombstones.strength_logs));
        }

        const cardioRows = await _fetchRowsByUserId(client, 'cardio_logs', userId);
        const cloudCardio = cardioRows.map(_normalizeCardioRow).filter(Boolean);
        const localCardio = readJson(STORAGE_KEYS.CARDIO_LOGS, []);
        if (cloudCardio.length > 0 || (Array.isArray(localCardio) && localCardio.length > 0)) {
          writeJson(STORAGE_KEYS.CARDIO_LOGS, _mergeById(cloudCardio, localCardio, tombstones.cardio_logs));
        }

        const activityRows = await _fetchRowsByUserId(client, 'activity_logs', userId);
        const cloudActivities = activityRows.map(_normalizeActivityRow).filter(Boolean);
        const localActivities = readJson(STORAGE_KEYS.ACTIVITY_LOGS, []);
        if (cloudActivities.length > 0 || (Array.isArray(localActivities) && localActivities.length > 0)) {
          writeJson(STORAGE_KEYS.ACTIVITY_LOGS, _mergeById(cloudActivities, localActivities, tombstones.activity_logs));
        }

        const saunaRows = await _fetchRowsByUserId(client, 'sauna_logs', userId);
        const cloudSauna = saunaRows.map(_normalizeSaunaRow).filter(Boolean);
        const localSauna = readJson(STORAGE_KEYS.SAUNA_LOGS, []);
        if (cloudSauna.length > 0 || (Array.isArray(localSauna) && localSauna.length > 0)) {
          writeJson(STORAGE_KEYS.SAUNA_LOGS, _mergeById(cloudSauna, localSauna, tombstones.sauna_logs));
        }

        const noteRows = await _fetchRowsByUserId(client, 'trainer_notes', userId);
        const cloudNotes = noteRows.map(_normalizeTrainerNoteRow).filter(Boolean);
        const localNotes = readJson(STORAGE_KEYS.TRAINER_NOTES, []);
        if (cloudNotes.length > 0 || (Array.isArray(localNotes) && localNotes.length > 0)) {
          writeJson(STORAGE_KEYS.TRAINER_NOTES, _mergeById(cloudNotes, localNotes, tombstones.trainer_notes));
        }

        try {
          const { data: catalogRows, error: catErr } = await client
            .from('custom_catalog')
            .select('id, owner_id, is_shared, data')
            .or(`owner_id.eq.${userId},is_shared.eq.true`);
          if (!catErr && Array.isArray(catalogRows) && catalogRows.length > 0) {
            const localCat = readJson(STORAGE_KEYS.CUSTOM_CATALOG, []);
            const mergedArr = Array.isArray(localCat) ? [...localCat] : [];
            catalogRows.forEach((row) => {
              const item = row && row.data && typeof row.data === 'object' ? row.data : null;
              if (item && item.name) {
                const idx = mergedArr.findIndex((x) => x.name === item.name);
                if (idx >= 0) mergedArr[idx] = { ...mergedArr[idx], ...item };
                else mergedArr.push(item);
              }
            });
            writeJson(STORAGE_KEYS.CUSTOM_CATALOG, mergedArr);
          }
        } catch (_e) {}

        const hydratedCtx = readJson(STORAGE_KEYS.COACH_CONTEXT, null);
        if (hydratedCtx && hydratedCtx.primaryGoal) {
          const weekSync = syncGoalBlockWeek(hydratedCtx);
          if (weekSync.changed) {
            writeJson(STORAGE_KEYS.COACH_CONTEXT, hydratedCtx);
            syncCoachContextToCloud(hydratedCtx).catch(() => {});
          }
        }

        saveUserCacheSnapshot(userId);
        _hydratedUserId = userId;
        notifyFrames('storage');
      } catch (err) {
        console.warn('Cloud hydration warning:', err);
      } finally {
        _hydratePromise = null;
      }
    })();

    await _hydratePromise;
  }

  // Bans and stars live in the signed-in user's own coach_context, never in the shared catalog.
  const _sameLift = (a, b) => {
    const id = global.BasementEngine?.liftIdentity || ((n) => String(n || '').trim().toLowerCase());
    return id(a) === id(b);
  };

  function getLiftPreferences() {
    const ctx = readJson(STORAGE_KEYS.COACH_CONTEXT, {}) || {};
    const list = (kind) => [...new Set([...(ctx.preferences?.[kind] || []), ...(ctx.exercisePreferences?.[kind] || [])])];
    return { favorites: list('favorites'), banned: list('banned') };
  }

  // kind: 'banned', 'favorites', or null to clear. Reads the saved context each time,
  // so a page left open cannot write one user's list into another user's account.
  function setLiftPreference(name, kind) {
    const prefs = getLiftPreferences();
    prefs.favorites = prefs.favorites.filter((n) => !_sameLift(n, name));
    prefs.banned = prefs.banned.filter((n) => !_sameLift(n, name));
    if (kind) prefs[kind].push(name);
    const ctx = { ...DEFAULT_COACH_CONTEXT, ...readJson(STORAGE_KEYS.COACH_CONTEXT, {}), preferences: prefs, exercisePreferences: prefs };
    writeJson(STORAGE_KEYS.COACH_CONTEXT, ctx);
    syncCoachContextToCloud(ctx);
    notifyFrames('storage');
    return prefs;
  }

  // Muscles this lift mainly trains that have fewer than 3 allowed lifts left.
  function getThinMuscles(name) {
    const { banned } = getLiftPreferences();
    const allowed = (global.BasementExercises?.getAllExercises?.() || []).filter((e) => !banned.some((b) => _sameLift(b, e.name)));
    return _getExerciseMovers(name).primaryMovers
      .map((muscle) => ({ muscle: muscle.replace(/_/g, ' '), left: allowed.filter((e) => _getExerciseMovers(e.name).primaryMovers.includes(muscle)).length }))
      .filter((m) => m.left < 3);
  }

  async function syncCoachContextToCloud(contextObj) {
    const user = getCurrentUser();
    if (!user || !user.id) return { ok: false, reason: 'not_signed_in' };
    saveUserCacheSnapshot(user.id);
    const client = getSupabaseClient();
    if (!client) return { ok: false, reason: 'no_client' };
    const { error } = await client.from('user_state').upsert(
      {
        user_id: user.id,
        key: 'coach_context',
        value: contextObj || {},
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id,key' }
    );
    if (error) {
      console.warn('user_state (coach_context) upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncSharedGeminiKeyToCloud(apiKey) {
    const user = getCurrentUser();
    if (!user || !user.id) return { ok: false, reason: 'not_signed_in' };
    const client = getSupabaseClient();
    if (!client) return { ok: false, reason: 'no_client' };
    const cleanKey = String(apiKey || '').trim();
    if (!cleanKey) return { ok: false, reason: 'empty_key' };
    const { error } = await client.from('app_config').upsert(
      {
        key: 'gemini_api_key',
        value: cleanKey,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'key' }
    );
    if (error) {
      console.warn('app_config (gemini_api_key) upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncTrainerDirectivesToCloud(directivesObj) {
    const user = getCurrentUser();
    if (!user || !user.id || !directivesObj) return { ok: false };
    saveUserCacheSnapshot(user.id); // sign-in restores this snapshot, so keep it current
    const client = getSupabaseClient();
    if (!client) return { ok: false };
    const { error } = await client.from('user_state').upsert(
      {
        user_id: user.id,
        key: 'trainer_directives',
        value: directivesObj,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id,key' }
    );
    if (error) {
      console.warn('user_state (trainer_directives) upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncCorrelationCacheToCloud(corrObj) {
    const user = getCurrentUser();
    if (!user || !user.id || !corrObj) return { ok: false };
    saveUserCacheSnapshot(user.id);
    const client = getSupabaseClient();
    if (!client) return { ok: false };
    const { error } = await client.from('user_state').upsert(
      {
        user_id: user.id,
        key: 'ai_correlations',
        value: corrObj,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id,key' }
    );
    if (error) {
      console.warn('user_state (ai_correlations) upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncTrainerReviewsToCloud(reviews) {
    const user = getCurrentUser();
    if (!user || !user.id || !reviews) return { ok: false };
    saveUserCacheSnapshot(user.id);
    const client = getSupabaseClient();
    if (!client) return { ok: false };
    const { error } = await client.from('user_state').upsert(
      { user_id: user.id, key: 'trainer_reviews', value: reviews, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,key' }
    );
    if (error) {
      console.warn('user_state (trainer_reviews) upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncCustomCatalogItemToCloud(item) {
    const user = getCurrentUser();
    if (!user || !user.id || !item) return { ok: false };
    const itemKey = item.id || item.name;
    if (!itemKey) return { ok: false };
    const client = getSupabaseClient();
    if (!client) return { ok: false };
    const cleanId = String(itemKey).replace(/[^a-zA-Z0-9_-]/g, '_');
    const rowId = `${user.id.slice(0, 8)}_${cleanId}`;
    const { error } = await client.from('custom_catalog').upsert(
      {
        id: rowId,
        owner_id: user.id,
        is_shared: true,
        data: item,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'owner_id,id' }
    );
    if (error) {
      console.warn('custom_catalog upsert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  async function syncLogsToCloud(logsArr, cardioArr, saunaArr, trainerNotesArr, activityArr) {
    const user = getCurrentUser();
    if (!user || !user.id) return { ok: false, reason: 'not_signed_in' };
    saveUserCacheSnapshot(user.id);
    const client = getSupabaseClient();
    if (!client) return { ok: false, reason: 'no_client' };

    const errors = [];
    const fallbackDate = _localTodayIso(0);
    const tombstones = _readTombstones();

    if (Array.isArray(logsArr)) {
      const keepIds = new Set(logsArr.map((x) => String(x.id)));
      const toDelete = (tombstones.strength_logs || []).filter((id) => id && !keepIds.has(String(id)));
      if (toDelete.length > 0) {
        const { error: delErr } = await client
          .from('strength_logs')
          .delete()
          .eq('user_id', user.id)
          .in('id', toDelete);
        if (delErr) {
          console.warn('strength_logs delete error:', delErr.message);
          errors.push(delErr.message);
        } else {
          _clearTombstones('strength_logs', toDelete);
        }
      }
      if (logsArr.length > 0) {
        const rows = logsArr.map((item) => {
          const extra = {};
          if (item.setNumber != null) extra.setNumber = item.setNumber;
          if (item.totalSets != null) extra.totalSets = item.totalSets;
          if (item.selectionSource != null) extra.selectionSource = String(item.selectionSource);
          if (item.prescribedWeight != null) extra.prescribedWeight = Number(item.prescribedWeight);
          if (item.prescribedReps != null) extra.prescribedReps = Number(item.prescribedReps);
          if (item.prescribedRpe != null) extra.prescribedRpe = Number(item.prescribedRpe);
          if (item.prescribedRestSec != null) extra.prescribedRestSec = Number(item.prescribedRestSec);
          ['decisionBasis', 'basisDetail', 'loadBasis', 'appVersion'].forEach((key) => {
            if (item[key]) extra[key] = String(item[key]).slice(0, 200);
          });
          return {
            id: String(item.id || ('m-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
            user_id: user.id,
            date: item.date || fallbackDate,
            exercise: String(item.exercise || 'Goblet Squat'),
            weight: item.weight != null ? Number(item.weight) : 0,
            band_level: item.bandLevel || item.band_level || null,
            reps: item.reps != null ? Math.round(Number(item.reps)) : 10,
            rpe: item.rpe != null ? Number(item.rpe) : 8.0,
            duration_sec: item.durationSec != null ? Math.round(Number(item.durationSec)) : null,
            sec_per_rep: item.secPerRep != null ? Number(item.secPerRep) : null,
            extra
          };
        });
        const { error } = await client
          .from('strength_logs')
          .upsert(rows, { onConflict: 'user_id,id' });
        if (error) {
          console.warn('strength_logs upsert error:', error.message);
          errors.push(error.message);
        }
      }
    }

    if (Array.isArray(cardioArr)) {
      const keepC = new Set(cardioArr.map((x) => String(x.id)));
      const delC = (tombstones.cardio_logs || []).filter((id) => id && !keepC.has(String(id)));
      if (delC.length > 0) {
        const { error: delCErr } = await client
          .from('cardio_logs')
          .delete()
          .eq('user_id', user.id)
          .in('id', delC);
        if (delCErr) {
          console.warn('cardio_logs delete error:', delCErr.message);
          errors.push(delCErr.message);
        } else {
          _clearTombstones('cardio_logs', delC);
        }
      }
      if (cardioArr.length > 0) {
        const rowsC = cardioArr.map((item) => {
          const extra = {};
          if (item.selectionSource != null) extra.selectionSource = String(item.selectionSource);
          if (item.aiRecommendedModality != null) extra.aiRecommendedModality = String(item.aiRecommendedModality);
          if (item.prescribedModality != null) extra.prescribedModality = String(item.prescribedModality);
          if (item.prescribedDuration != null) extra.prescribedDuration = Number(item.prescribedDuration);
          if (item.prescribedDistance != null) extra.prescribedDistance = Number(item.prescribedDistance);
          if (item.prescribedIncline != null) extra.prescribedIncline = Number(item.prescribedIncline);
          if (item.prescribedResistance != null) extra.prescribedResistance = Number(item.prescribedResistance);
          if (item.prescribedRpe != null) extra.prescribedRpe = Number(item.prescribedRpe);
          return {
            id: String(item.id || ('c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
            user_id: user.id,
            date: item.date || fallbackDate,
            modality: String(item.modality || 'Rowing'),
            duration: item.duration != null ? Number(item.duration) : 30,
            distance: item.distance != null ? Number(item.distance) : null,
            incline: item.incline != null ? Number(item.incline) : 0,
            resistance: item.resistance != null ? Math.round(Number(item.resistance)) : null,
            meters: item.meters != null ? Math.round(Number(item.meters)) : null,
            rpe: item.rpe != null ? Number(item.rpe) : 7.5,
            extra
          };
        });
        const { error } = await client
          .from('cardio_logs')
          .upsert(rowsC, { onConflict: 'user_id,id' });
        if (error) {
          console.warn('cardio_logs upsert error:', error.message);
          errors.push(error.message);
        }
      }
    }

    if (Array.isArray(saunaArr)) {
      const keepS = new Set(saunaArr.map((x) => String(x.id)));
      const delS = (tombstones.sauna_logs || []).filter((id) => id && !keepS.has(String(id)));
      if (delS.length > 0) {
        const { error: delSErr } = await client
          .from('sauna_logs')
          .delete()
          .eq('user_id', user.id)
          .in('id', delS);
        if (delSErr) {
          console.warn('sauna_logs delete error:', delSErr.message);
          errors.push(delSErr.message);
        } else {
          _clearTombstones('sauna_logs', delS);
        }
      }
      if (saunaArr.length > 0) {
        const rowsS = saunaArr.map((item) => ({
          id: String(item.id || ('s-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
          user_id: user.id,
          date: item.date || fallbackDate,
          duration: item.duration != null ? Math.round(Number(item.duration)) : 20,
          type: String(item.type || 'Traditional Dry Sauna'),
          timing: String(item.timing || 'Post-Lift'),
          extra: {}
        }));
        const { error } = await client
          .from('sauna_logs')
          .upsert(rowsS, { onConflict: 'user_id,id' });
        if (error) {
          console.warn('sauna_logs upsert error:', error.message);
          errors.push(error.message);
        }
      }
    }

    if (Array.isArray(trainerNotesArr)) {
      const keepN = new Set(trainerNotesArr.map((x) => String(x.id)));
      const delN = (tombstones.trainer_notes || []).filter((id) => id && !keepN.has(String(id)));
      if (delN.length > 0) {
        const { error: delNErr } = await client
          .from('trainer_notes')
          .delete()
          .eq('user_id', user.id)
          .in('id', delN);
        if (delNErr) {
          console.warn('trainer_notes delete error:', delNErr.message);
          errors.push(delNErr.message);
        } else {
          _clearTombstones('trainer_notes', delN);
        }
      }
      if (trainerNotesArr.length > 0) {
        const rowsN = trainerNotesArr.map((item) => ({
          id: String(item.id || ('note-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
          user_id: user.id,
          date: item.date || fallbackDate,
          note_type: String(item.phase || item.note_type || 'pre_workout'),
          content: String(item.transcript || item.content || ''),
          extra: {
            time: item.time || '',
            aiReply: item.aiReply || ''
          }
        }));
        const { error } = await client
          .from('trainer_notes')
          .upsert(rowsN, { onConflict: 'user_id,id' });
        if (error) {
          console.warn('trainer_notes upsert error:', error.message);
          errors.push(error.message);
        }
      }
    }

    const actList = Array.isArray(activityArr) ? activityArr : readJson(STORAGE_KEYS.ACTIVITY_LOGS, null);
    if (Array.isArray(actList)) {
      const keepA = new Set(actList.map((x) => String(x.id)));
      const delA = (tombstones.activity_logs || []).filter((id) => id && !keepA.has(String(id)));
      if (delA.length > 0) {
        const { error: delAErr } = await client
          .from('activity_logs')
          .delete()
          .eq('user_id', user.id)
          .in('id', delA);
        if (delAErr) {
          console.warn('activity_logs delete error:', delAErr.message);
          errors.push(delAErr.message);
        } else {
          _clearTombstones('activity_logs', delA);
        }
      }
      if (actList.length > 0) {
        const normFn = global.BasementExercises && typeof global.BasementExercises.normalizeTo14Muscles === 'function'
          ? global.BasementExercises.normalizeTo14Muscles
          : (arr) => (Array.isArray(arr) ? arr : []);
        const rowsA = actList.map((item) => {
          const ex = item.extra && typeof item.extra === 'object' ? item.extra : {};
          return {
            id: String(item.id || ('act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
            user_id: user.id,
            date: item.date || fallbackDate,
            label: String(item.label || item.activity || 'Activity'),
            duration_min: item.durationMin != null ? Math.round(Number(item.durationMin)) : (item.duration != null ? Math.round(Number(item.duration)) : 30),
            perceived_rpe: item.perceivedRpe != null ? Number(item.perceivedRpe) : (item.rpe != null ? Number(item.rpe) : 7.0),
            extra: {
              regions: normFn(ex.regions || item.regions),
              impactLevel: ex.impactLevel || item.impactLevel || 'moderate',
              systemicLoad: ex.systemicLoad || item.systemicLoad || 'moderate',
              injuryRiskFlags: Array.isArray(ex.injuryRiskFlags) ? ex.injuryRiskFlags : [],
              notes: ex.notes || item.notes || ''
            }
          };
        });
        const { error: actErr } = await client
          .from('activity_logs')
          .upsert(rowsA, { onConflict: 'user_id,id' });
        if (actErr) {
          console.warn('activity_logs upsert error:', actErr.message);
          errors.push(actErr.message);
        }
      }
    }

    return { ok: errors.length === 0, errors };
  }

  async function pushAllToCloud(userId) {
    const uid = userId || (getCurrentUser() && getCurrentUser().id);
    if (!uid) return { ok: false };
    const ctx = readJson(STORAGE_KEYS.COACH_CONTEXT, null);
    if (ctx) await syncCoachContextToCloud(ctx);
    const dir = readJson(STORAGE_KEYS.TRAINER_DIRECTIVES, null);
    if (dir) await syncTrainerDirectivesToCloud(dir);
    const corr = readJson(STORAGE_KEYS.CORRELATION_CACHE, null);
    if (corr) await syncCorrelationCacheToCloud(corr);
    const reviews = readJson(STORAGE_KEYS.TRAINER_REVIEWS, null);
    if (reviews) await syncTrainerReviewsToCloud(reviews);
    const logs = readJson(STORAGE_KEYS.LOGS, []);
    const cardio = readJson(STORAGE_KEYS.CARDIO_LOGS, []);
    const sauna = readJson(STORAGE_KEYS.SAUNA_LOGS, []);
    const notes = readJson(STORAGE_KEYS.TRAINER_NOTES, []);
    const activities = readJson(STORAGE_KEYS.ACTIVITY_LOGS, []);
    const logRes = await syncLogsToCloud(logs, cardio, sauna, notes, activities);
    const customCat = readJson(STORAGE_KEYS.CUSTOM_CATALOG, []);
    if (Array.isArray(customCat)) {
      for (const item of customCat) {
        await syncCustomCatalogItemToCloud(item);
      }
    }
    return logRes;
  }

  async function uploadCatalogImage(userId, exerciseName, stage, dataUrl) {
    const client = getSupabaseClient();
    if (!client || !userId || !dataUrl) return dataUrl;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const safeName = String(exerciseName || 'lift')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const path = `${userId}/${safeName}-${stage}-${Date.now()}.jpg`;
    const { error } = await client.storage
      .from('exercise-images')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    const { data } = client.storage.from('exercise-images').getPublicUrl(path);
    return data && data.publicUrl ? data.publicUrl : dataUrl;
  }

  async function signInWithGoogle() {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Supabase client is not configured. Check BASEMENT_SUPABASE_CONFIG.');
    }
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: global.location.origin + global.location.pathname
      }
    });
    if (error) throw error;
    return data;
  }

  async function signInWithEmailPassword(email, password) {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Supabase client is not configured. Check BASEMENT_SUPABASE_CONFIG.');
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const prevUser = getCurrentUser();
    if (prevUser && prevUser.id) {
      saveUserCacheSnapshot(prevUser.id);
    }
    _hydratedUserId = null;
    clearActiveUserLocalState();
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    _session = null;
    _authReady = true;
    _emitAuth();
  }

  function notifyFrames(eventName = 'storage') {
    try {
      global.dispatchEvent(new Event(eventName));
      const frames = document.querySelectorAll('iframe');
      frames.forEach((frame) => {
        try {
          if (frame.contentWindow) {
            frame.contentWindow.dispatchEvent(new Event(eventName));
          }
        } catch (_e) {}
      });
    } catch (_e) {}
  }

  async function initAuth() {
    const parentSess = _getParentSession();
    if (parentSess && parentSess.user) {
      _session = parentSess;
      _authReady = true;
      _emitAuth();
      return _session;
    }

    const client = getSupabaseClient();
    if (!client || !client.auth) {
      _session = null;
      _authReady = true;
      _emitAuth();
      return null;
    }

    const { data } = await client.auth.getSession();
    _session = data && data.session ? data.session : null;
    if (_session && _session.user) {
      restoreOrResetUserState(_session.user.id);
      await hydrateUserFromCloud(_session.user.id, false);
    }
    _authReady = true;
    _emitAuth();

    client.auth.onAuthStateChange(async (event, nextSession) => {
      const prevUserId = _session && _session.user ? _session.user.id : null;
      const nextUserId = nextSession && nextSession.user ? nextSession.user.id : null;

      if (event === 'SIGNED_OUT' || !nextUserId) {
        if (prevUserId) saveUserCacheSnapshot(prevUserId);
        _hydratedUserId = null;
        clearActiveUserLocalState();
        _session = null;
        _authReady = true;
        _emitAuth();
        return;
      }

      if (prevUserId && prevUserId !== nextUserId) {
        saveUserCacheSnapshot(prevUserId);
        _hydratedUserId = null;
        clearActiveUserLocalState(); // saved circuits and pending deletions belong to the last user too
      }

      _session = nextSession;
      restoreOrResetUserState(nextUserId);
      _authReady = true;
      _emitAuth();
      await hydrateUserFromCloud(nextUserId, prevUserId !== nextUserId);
    });

    return _session;
  }


  // =========================================================================
  // COMPILED ATHLETE PHYSIOLOGICAL & PROGRAMMING MODEL (compileAthleteAnalytics)
  // =========================================================================
  function _getExerciseMovers(exName) {
    const clean = String(exName || '').trim();
    // Resolve alternate names first, so 'Pike Push-Up' gets its real muscles and equipment
    const low = global.BasementEngine?.liftIdentity ? global.BasementEngine.liftIdentity(clean) : clean.toLowerCase();
    if (global.BasementExercises) {
      const baseList = Array.isArray(global.BasementExercises.BASE_EXERCISES) ? global.BasementExercises.BASE_EXERCISES : [];
      const found = baseList.find((e) => e && e.name && e.name.toLowerCase() === low);
      if (found && Array.isArray(found.primaryMovers)) {
        return {
          primaryMovers: found.primaryMovers,
          secondaryMovers: Array.isArray(found.secondaryMovers) ? found.secondaryMovers : [],
          equipment: found.equipment || 'Dumbbell',
          defaultWeight: Number(found.weight) || 0,
          defaultReps: Number(found.reps) || 12
        };
      }
      if (typeof global.BasementExercises.inferMoversFromText === 'function') {
        const inf = global.BasementExercises.inferMoversFromText(clean);
        const equipment = global.BasementExercises.inferEquipment(clean);
        return { primaryMovers: inf.primaryMovers, secondaryMovers: inf.secondaryMovers, equipment, defaultWeight: equipment === 'Dumbbell' ? 25 : 0, defaultReps: 12 };
      }
    }
    return { primaryMovers: ['core'], secondaryMovers: [], equipment: 'Dumbbell', defaultWeight: 25, defaultReps: 12 };
  }

  function _sorenessZoneForMuscle(muscleKey) {
    if (muscleKey === 'quads') return 'quads';
    if (muscleKey === 'hamstrings' || muscleKey === 'glutes') return 'posterior';
    if (muscleKey === 'calves' || muscleKey === 'tibialis') return 'calves';
    if (muscleKey === 'chest' || muscleKey === 'front_delts') return 'chest';
    if (muscleKey === 'lats' || muscleKey === 'upper_back') return 'back';
    if (muscleKey === 'side_delts' || muscleKey === 'rear_delts') return 'shoulders_arms';
    return null;
  }

  function _getSorenessLevelForKey(sorenessMap, zoneKey) {
    if (!sorenessMap || !zoneKey) return 0;
    const labelMap = {
      quads: 'Quads',
      posterior: 'Hamstrings & Glutes',
      calves: 'Calves & Shins',
      chest: 'Chest & Front Delts',
      back: 'Lats & Upper Back',
      shoulders_arms: 'Side Delts & Arms'
    };
    const raw = sorenessMap[zoneKey] !== undefined ? sorenessMap[zoneKey] : sorenessMap[labelMap[zoneKey]];
    if (raw === 2 || raw === 'Sore ⊘') return 2;
    if (raw === 1 || raw === 'Tight') return 1;
    return 0;
  }

  function compileAthleteAnalytics(ctxObj, strengthLogsArr, cardioLogsArr, saunaLogsArr, todayIsoOverride) {
    const todayIso = todayIsoOverride || _localTodayIso(0);
    const cut7Iso = _localTodayIso(-7);
    const cut14Iso = _localTodayIso(-14);
    const cut42Iso = _localTodayIso(-42);

    const ctx = ctxObj || readJson(STORAGE_KEYS.COACH_CONTEXT, DEFAULT_COACH_CONTEXT);
    const wLogs = Array.isArray(strengthLogsArr) ? strengthLogsArr : readJson(STORAGE_KEYS.LOGS, []);
    const cLogs = Array.isArray(cardioLogsArr) ? cardioLogsArr : readJson(STORAGE_KEYS.CARDIO_LOGS, []);
    const sLogs = Array.isArray(saunaLogsArr) ? saunaLogsArr : readJson(STORAGE_KEYS.SAUNA_LOGS, []);

    const logs7d = wLogs.filter((l) => (l.date || '') >= cut7Iso);
    const logs14d = wLogs.filter((l) => (l.date || '') >= cut14Iso);
    const logs42d = wLogs.filter((l) => (l.date || '') >= cut42Iso);
    const cardio7d = cLogs.filter((c) => (c.date || '') >= cut7Iso);
    const cardio42d = cLogs.filter((c) => (c.date || '') >= cut42Iso);
    const rawActLogs = readJson(STORAGE_KEYS.ACTIVITY_LOGS, []);
    const actLogs = Array.isArray(rawActLogs) ? rawActLogs : [];
    const act7d = actLogs.filter((a) => (a.date || '') >= cut7Iso);
    const act42d = actLogs.filter((a) => (a.date || '') >= cut42Iso);

    // 1. Fractional Per-Muscle Weekly Volume Ledger (calibrated to home-gym 25-40m circuits)
    const ALL_MUSCLES = ['quads', 'hamstrings', 'glutes', 'lats', 'upper_back', 'chest', 'front_delts', 'side_delts', 'rear_delts', 'calves', 'tibialis', 'adductors', 'abductors', 'core'];
    const completedByMuscle = {};
    ALL_MUSCLES.forEach((m) => { completedByMuscle[m] = 0; });

    logs7d.forEach((l) => {
      const movers = _getExerciseMovers(l.exercise);
      movers.primaryMovers.forEach((m) => {
        if (completedByMuscle[m] !== undefined) completedByMuscle[m] += 1.0;
      });
      movers.secondaryMovers.forEach((m) => {
        if (completedByMuscle[m] !== undefined) completedByMuscle[m] += 0.5;
      });
    });

    const goalTitle = `${ctx.primaryGoal?.title || ''} ${ctx.secondaryGoal?.title || ''}`.toLowerCase();
    const daysPerWk = Number(ctx.modalityPreferences?.targetDaysPerWeek) || 5;
    const scaleFactor = Math.max(0.6, Math.min(1.3, daysPerWk / 5));
    const targetsByMuscle = {
      quads: Math.round(9 * scaleFactor),
      hamstrings: Math.round(8 * scaleFactor),
      glutes: Math.round(9 * scaleFactor),
      lats: Math.round(9 * scaleFactor),
      upper_back: Math.round(9 * scaleFactor),
      chest: Math.round(8 * scaleFactor),
      front_delts: Math.round(6 * scaleFactor),
      side_delts: Math.round(8 * scaleFactor),
      rear_delts: Math.round(8 * scaleFactor),
      calves: Math.round(6 * scaleFactor),
      tibialis: Math.round(4 * scaleFactor),
      adductors: Math.round(4 * scaleFactor),
      abductors: Math.round(6 * scaleFactor),
      core: Math.round(8 * scaleFactor)
    };

    if (/v-taper|back|lat|posture|pull/.test(goalTitle)) {
      targetsByMuscle.lats += 4;
      targetsByMuscle.upper_back += 3;
      targetsByMuscle.side_delts += 3;
      targetsByMuscle.rear_delts += 3;
    }
    if (/calf|shin|ankle|running armor/.test(goalTitle)) {
      targetsByMuscle.calves += 4;
      targetsByMuscle.tibialis += 4;
      targetsByMuscle.abductors += 3;
    }
    if (/chest|push|bench/.test(goalTitle)) {
      targetsByMuscle.chest += 4;
      targetsByMuscle.front_delts += 2;
      targetsByMuscle.side_delts += 2;
    }
    if (/leg|squat|glute|lower/.test(goalTitle)) {
      targetsByMuscle.quads += 3;
      targetsByMuscle.hamstrings += 3;
      targetsByMuscle.glutes += 3;
    }

    const sorenessMap = ctx.sorenessMap || {};
    const muscleLedger = {};
    const laggingMuscles = [];
    const soreAvoidMuscles = [];

    ALL_MUSCLES.forEach((m) => {
      const done = Number(completedByMuscle[m].toFixed(1));
      const baseTarget = Math.max(3, targetsByMuscle[m] || 6);
      const sZone = _sorenessZoneForMuscle(m);
      const sLvl = _getSorenessLevelForKey(sorenessMap, sZone);
      const effectiveTarget = sLvl === 2 ? 0 : (sLvl === 1 ? Math.max(2, Math.round(baseTarget * 0.6)) : baseTarget);
      const remaining = Math.max(0, Number((effectiveTarget - done).toFixed(1)));
      const pct = effectiveTarget > 0 ? Math.min(100, Math.round((done / effectiveTarget) * 100)) : 100;
      muscleLedger[m] = {
        muscle: m,
        completed: done,
        target: effectiveTarget,
        baseTarget,
        remaining,
        pct,
        sorenessLevel: sLvl
      };
      if (sLvl === 2) {
        soreAvoidMuscles.push(m);
      } else if (remaining > 0) {
        laggingMuscles.push({ muscle: m, done, target: effectiveTarget, remaining, pct });
      }
    });
    laggingMuscles.sort((a, b) => a.pct - b.pct || b.remaining - a.remaining);

    // 2. Acute:Chronic Workload Ratio (ACWR = 7d / chronic weekly avg scaled by actual active weeks [2..6])
    const acuteTonnage = logs7d.reduce((s, l) => s + (Number(l.weight) || 0) * (Number(l.reps) || 0), 0);
    const chronicTonnage = logs42d.reduce((s, l) => s + (Number(l.weight) || 0) * (Number(l.reps) || 0), 0);
    const strengthDatesSorted = [...new Set(logs42d.map((l) => l.date).filter(Boolean))].sort();
    const strengthSpanDays = strengthDatesSorted.length >= 2
      ? Math.round((new Date(strengthDatesSorted[strengthDatesSorted.length - 1]) - new Date(strengthDatesSorted[0])) / 86400000)
      : 0;
    const strengthActiveWeeks = Math.max(2, Math.min(6, Math.ceil((strengthSpanDays + 1) / 7)));
    const chronicWeeklyTonnage = chronicTonnage / strengthActiveWeeks;
    const hasStrengthHistory = strengthSpanDays >= 10 && chronicWeeklyTonnage >= 500;
    const strengthAcwr = hasStrengthHistory
      ? Number((acuteTonnage / chronicWeeklyTonnage).toFixed(2))
      : null;

    const runCardio42d = cardio42d.filter((c) => /run|walk/.test((c.modality || '').toLowerCase()));
    const acuteRunMiles = cardio7d.filter((c) => /run|walk/.test((c.modality || '').toLowerCase())).reduce((s, c) => s + (Number(c.distance) || 0), 0);
    const chronicRunMiles = runCardio42d.reduce((s, c) => s + (Number(c.distance) || 0), 0);
    const runDatesSorted = [...new Set(runCardio42d.map((c) => c.date).filter(Boolean))].sort();
    const runSpanDays = runDatesSorted.length >= 2
      ? Math.round((new Date(runDatesSorted[runDatesSorted.length - 1]) - new Date(runDatesSorted[0])) / 86400000)
      : 0;
    const runActiveWeeks = Math.max(2, Math.min(6, Math.ceil((runSpanDays + 1) / 7)));
    const chronicWeeklyRunMiles = chronicRunMiles / runActiveWeeks;
    const hasImpactHistory = runSpanDays >= 10 && chronicWeeklyRunMiles >= 1.5;
    const impactAcwr = hasImpactHistory
      ? Number((acuteRunMiles / chronicWeeklyRunMiles).toFixed(2))
      : null;

    const hasAnyAcwrHistory = hasStrengthHistory || hasImpactHistory;
    const peakAcwr = hasAnyAcwrHistory
      ? Math.max(strengthAcwr || 0, impactAcwr || 0)
      : 1.0;
    let acwrStatus = 'insufficient_history';
    if (hasAnyAcwrHistory) {
      if (peakAcwr >= 1.5) acwrStatus = 'danger_spike';
      else if (peakAcwr >= 1.3) acwrStatus = 'elevated_caution';
      else if (peakAcwr < 0.75 && logs42d.length >= 12) acwrStatus = 'under_stimulated';
      else acwrStatus = 'sweet_spot';
    }

    // 3. Per-Exercise Double-Progression, RPE-at-Matched-Load Drift (+/-2.5 lb band & 3-session smoothing), Rep-Velocity Decay & Rotation Memory
    const byExercise = {};
    wLogs.forEach((l) => {
      const name = String(l.exercise || '').trim();
      if (!name) return;
      const key = global.BasementEngine?.liftIdentity ? global.BasementEngine.liftIdentity(name) : name;
      if (!byExercise[key]) byExercise[key] = [];
      byExercise[key].push(l);
    });

    const exerciseModels = {};
    let rpeDriftCount = 0;
    let velocityDecayCount = 0;

    const byLogOrder = global.BasementEngine?.compareLogOrder
      || ((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    Object.values(byExercise).forEach((rawList) => {
      const sorted = rawList.slice().sort(byLogOrder);
      // Last set of the last session = the working weight after any mid-session drop
      const latest = sorted[sorted.length - 1];
      const exName = String(latest.exercise).trim();
      const movers = _getExerciseMovers(exName);
      const lastDate = latest?.date || '';
      const daysSinceLast = lastDate
        ? Math.max(0, Math.round((new Date(todayIso) - new Date(lastDate)) / 86400000))
        : 99;
      const sessions14d = new Set(sorted.filter((x) => (x.date || '') >= cut14Iso).map((x) => x.date)).size;

      // Double progression rule
      const lastW = Number(latest?.weight) || movers.defaultWeight || 0;
      const lastR = Number(latest?.reps) || movers.defaultReps || 10;
      const lastRpe = Number(latest?.rpe) || 8.0;
      const targetCeiling = Math.max(12, movers.defaultReps + 2);
      // Add load only when every set at the working weight cleared the target, not just one
      const clearedAllSets = sorted
        .filter((x) => (x.date || '') === lastDate && (Number(x.weight) || 0) === (Number(latest.weight) || 0))
        .every((x) => (Number(x.reps) || 0) >= targetCeiling && (Number(x.rpe) || 8.0) <= 8.0);
      let nextWeight = lastW;
      let nextReps = lastR;
      let progressionCue = '';

      if (movers.equipment === 'Dumbbell' && lastW > 0) {
        if (lastW >= 50 && clearedAllSets) {
          nextWeight = 50;
          nextReps = lastR;
          progressionCue = `At 50-lb DB cap (${lastW}lb × ${lastR} @ RPE ${lastRpe}): hold 50 lb, slow lowering to 4s + 2s pause or switch to unilateral variant.`;
        } else if (clearedAllSets && lastW < 50) {
          nextWeight = Math.min(50, lastW + 2.5);
          nextReps = Math.max(8, movers.defaultReps - 2);
          progressionCue = `Double-progression bump: cleared ${lastW}lb × ${lastR} @ RPE ${lastRpe} → step up to ${nextWeight} lb × ${nextReps}.`;
        } else if (lastRpe >= 9.0) {
          nextWeight = lastW;
          nextReps = Math.max(6, lastR - 1);
          progressionCue = `High fatigue on last set (RPE ${lastRpe}) → hold ${lastW} lb × ${nextReps} with strict form.`;
        } else {
          nextWeight = lastW;
          nextReps = Math.min(targetCeiling, lastR + 1);
          progressionCue = `Build reps at ${lastW} lb: aim for ${nextReps} reps (up from ${lastR}) before adding load.`;
        }
      } else if (lastR < 3) {
        // A 1-2 rep band/bodyweight entry is a placeholder or typo, not a working set
        nextReps = movers.defaultReps;
        progressionCue = `Last entry shows only ${lastR} rep(s) → restart at ${nextReps} controlled reps.`;
      } else {
        nextReps = lastRpe <= 7.5 ? lastR + 2 : lastR;
        progressionCue = `Last logged ${lastR} reps @ RPE ${lastRpe} → target ${nextReps} controlled reps.`;
      }

      // RPE drift & Rep-Velocity (secPerRep) decay within +/- 2.5 lb tolerance band & 3-point smoothing
      // One averaged point per session, so normal tiring across sets is not read as drift
      const nearByDate = {};
      sorted.filter((x) => Math.abs((Number(x.weight) || 0) - lastW) <= 2.5)
        .forEach((x) => { (nearByDate[x.date] = nearByDate[x.date] || []).push(x); });
      const avg = (vals) => (vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null);
      const nearLoadLogs = Object.values(nearByDate).map((sets) => ({
        rpe: avg(sets.map((x) => Number(x.rpe) || 8.0)),
        secPerRep: avg(sets.map((x) => Number(x.secPerRep)).filter((v) => v > 0 && v <= 12))
      }));
      let rpeDriftDelta = 0;
      let velocitySlowdownPct = 0;
      if (nearLoadLogs.length >= 3) {
        const recentThree = nearLoadLogs.slice(-3);
        const priorTwoAvgRpe = ((Number(recentThree[0].rpe) || lastRpe) + (Number(recentThree[1].rpe) || lastRpe)) / 2;
        const latestThreeRpe = Number(recentThree[2].rpe) || lastRpe;
        rpeDriftDelta = Number((latestThreeRpe - priorTwoAvgRpe).toFixed(1));
        if (rpeDriftDelta >= 0.8) rpeDriftCount += 1;

        const validVels = nearLoadLogs
          .filter((x) => Number(x.secPerRep) > 0 && Number(x.secPerRep) <= 12)
          .map((x) => Number(x.secPerRep));
        if (validVels.length >= 3) {
          const priorVels = validVels.slice(-3, -1);
          const baselineVel = (priorVels[0] + priorVels[1]) / 2;
          const latestVel = validVels[validVels.length - 1];
          if (baselineVel > 0) {
            velocitySlowdownPct = Math.round(((latestVel - baselineVel) / baselineVel) * 100);
            if (velocitySlowdownPct >= 20) velocityDecayCount += 1;
          }
        }
      }

      exerciseModels[exName] = {
        exercise: exName,
        lastDate,
        daysSinceLast,
        sessions14d,
        lastWeight: lastW,
        lastReps: lastR,
        lastRpe,
        nextWeight,
        nextReps,
        progressionCue,
        rpeDriftDelta,
        velocitySlowdownPct
      };
    });

    // 4. Composite Fatigue Score (0-100, higher = more fatigued) & Auto-Deload Signal
    const avgRpe7d = logs7d.length
      ? Number((logs7d.reduce((s, l) => s + (Number(l.rpe) || 8.0), 0) / logs7d.length).toFixed(1))
      : 8.0;
    const soreZonesCount = Object.values(sorenessMap).filter((v) => v === 1 || v === 2 || v === 'Tight' || v === 'Sore ⊘').length;
    const sleepHrs = ctx.sleepHours != null ? Number(ctx.sleepHours) : null;

    let fatigueScore = 25;
    if (avgRpe7d >= 8.9) fatigueScore += 25;
    else if (avgRpe7d >= 8.4) fatigueScore += 12;
    if (acwrStatus !== 'insufficient_history') {
      if (peakAcwr >= 1.5) fatigueScore += 22;
      else if (peakAcwr >= 1.3) fatigueScore += 10;
    }
    fatigueScore += Math.min(20, rpeDriftCount * 8 + velocityDecayCount * 10);
    fatigueScore += Math.min(15, soreZonesCount * 4);
    if (sleepHrs !== null && sleepHrs > 0 && sleepHrs < 6.5) fatigueScore += 12;
    fatigueScore = Math.max(0, Math.min(100, Math.round(fatigueScore)));

    // Hard effort steps down in two stages: a 7-day average of 8.9+ caps the next session
    // at RPE 7.5 (buildSessionEffortGameplan); keeping it up over 3+ lifting days deloads.
    const sustainedHardEffort = avgRpe7d >= 8.9 && new Set(logs7d.map((l) => l.date)).size >= 3;
    const deloadReasons = [];
    if (avgRpe7d >= 8.9) deloadReasons.push(`7d avg RPE ${avgRpe7d}`);
    if (acwrStatus !== 'insufficient_history' && peakAcwr >= 1.4) deloadReasons.push(`ACWR spike ${peakAcwr}`);
    if (rpeDriftCount > 0) deloadReasons.push(`RPE drift on ${rpeDriftCount} lift(s)`);
    if (velocityDecayCount > 0) deloadReasons.push(`rep-velocity slowdown on ${velocityDecayCount} lift(s)`);
    if (soreZonesCount >= 3) deloadReasons.push(`${soreZonesCount} sore muscle zones`);
    if (sleepHrs !== null && sleepHrs > 0 && sleepHrs < 6.5) deloadReasons.push(`low sleep (${sleepHrs}h)`);

    // Sport / Life Load lane: tracks dated incidental activities without polluting strength hypertrophy set ledger
    const norm14 = global.BasementExercises && typeof global.BasementExercises.normalizeTo14Muscles === 'function'
      ? global.BasementExercises.normalizeTo14Muscles
      : (arr) => (Array.isArray(arr) ? arr : []);

    const sportRegionNudge = {};
    ALL_MUSCLES.forEach((m) => { sportRegionNudge[m] = 0; });
    let sportImpactScore7d = 0;
    let sportImpactScore42d = 0;
    let sportSystemicPenalty = 0;
    let sportMinutes7d = 0;
    let sportMinutes42d = 0;
    const sportRiskFlags7d = new Set();

    act42d.forEach((a) => {
      const ex = a.extra && typeof a.extra === 'object' ? a.extra : {};
      const dur = Math.max(5, Number(a.durationMin ?? a.duration) || 30);
      const rpe = Math.max(1, Math.min(10, Number(a.perceivedRpe ?? a.rpe) || 7.0));
      const impLvl = String(ex.impactLevel || 'moderate').toLowerCase();
      const sysLvl = String(ex.systemicLoad || 'moderate').toLowerCase();
      const impWeight = impLvl === 'high' ? 1.5 : (impLvl === 'low' ? 0.4 : 0.9);
      const durScale = Math.min(2.0, Math.max(0.5, dur / 30));
      const impactUnits = Number((durScale * impWeight).toFixed(2));

      sportMinutes42d += dur;
      sportImpactScore42d += impactUnits;

      if ((a.date || '') >= cut7Iso) {
        sportMinutes7d += dur;
        sportImpactScore7d += impactUnits;
        (Array.isArray(ex.injuryRiskFlags) ? ex.injuryRiskFlags : []).forEach((f) => sportRiskFlags7d.add(String(f)));

        const sysMult = sysLvl === 'high' ? 8 : (sysLvl === 'low' ? 2 : 5);
        const daysAgo = Math.max(0, Math.round((new Date(todayIso) - new Date(a.date || todayIso)) / 86400000));
        const recencyDecay = daysAgo === 0 ? 1.0 : (daysAgo === 1 ? 0.75 : 0.4);
        sportSystemicPenalty += sysMult * recencyDecay * Math.min(1.5, rpe / 7.5);

        // Dominant movers nudge (weighted well below direct strength sets: max ~0.55 nudge per activity)
        const domRegions = norm14(ex.regions || a.regions).slice(0, 4);
        const nudgeScale = Math.min(0.55, 0.25 * durScale * (sysLvl === 'high' ? 1.25 : 1.0) * recencyDecay);
        domRegions.forEach((m) => {
          if (sportRegionNudge[m] !== undefined) {
            sportRegionNudge[m] = Number((sportRegionNudge[m] + nudgeScale).toFixed(2));
          }
        });
      }
    });

    const sportDatesSorted = [...new Set(act42d.map((a) => a.date).filter(Boolean))].sort();
    const sportSpanDays = sportDatesSorted.length >= 2
      ? Math.round((new Date(sportDatesSorted[sportDatesSorted.length - 1]) - new Date(sportDatesSorted[0])) / 86400000)
      : 0;
    const sportActiveWeeks = Math.max(2, Math.min(6, Math.ceil((sportSpanDays + 1) / 7)));
    const chronicWeeklySportImpact = sportImpactScore42d / sportActiveWeeks;
    const combinedImpact7d = acuteRunMiles + sportImpactScore7d;
    const combinedImpact42dChronicWeekly = chronicWeeklyRunMiles + chronicWeeklySportImpact;
    const sportAwareImpactAcwr = (hasImpactHistory || combinedImpact42dChronicWeekly >= 1.5)
      ? Number((combinedImpact7d / Math.max(1.0, combinedImpact42dChronicWeekly)).toFixed(2))
      : impactAcwr;

    const actFatigueAdd = Math.min(18, Math.round(sportSystemicPenalty));
    if (actFatigueAdd > 0) {
      fatigueScore = Math.max(0, Math.min(100, fatigueScore + actFatigueAdd));
      if (sportSystemicPenalty >= 7) {
        deloadReasons.push(`recent sport/life load (${act7d.length} session(s))`);
      }
    }
    const finalShouldAutoDeload = fatigueScore >= 68 || sustainedHardEffort;

    return {
      todayIso,
      muscleLedger,
      laggingMuscles,
      soreAvoidMuscles,
      sportLifeLoad: {
        sessions7d: act7d.length,
        sessions42d: act42d.length,
        minutes7d: sportMinutes7d,
        minutes42d: sportMinutes42d,
        impactScore7d: Number(sportImpactScore7d.toFixed(1)),
        regionNudge: sportRegionNudge,
        riskFlags7d: [...sportRiskFlags7d],
        recentLogs: act7d.slice(0, 8)
      },
      acwr: {
        strengthAcwr,
        impactAcwr: sportAwareImpactAcwr,
        peakAcwr: Math.max(strengthAcwr || 0, sportAwareImpactAcwr || 0) || 1.0,
        status: acwrStatus === 'insufficient_history' && combinedImpact42dChronicWeekly >= 1.5
          ? (sportAwareImpactAcwr >= 1.5 ? 'danger_spike' : (sportAwareImpactAcwr >= 1.3 ? 'elevated_caution' : 'sweet_spot'))
          : acwrStatus,
        acuteTonnage,
        chronicWeeklyTonnage: Math.round(chronicWeeklyTonnage)
      },
      exerciseModels,
      fatigue: {
        score: fatigueScore,
        avgRpe7d,
        rpeDriftCount,
        velocityDecayCount,
        shouldAutoDeload: finalShouldAutoDeload,
        deloadReasonSummary: deloadReasons.join(', ')
      }
    };
  }

  global.BasementDB = {
    STORAGE_KEYS,
    DEFAULT_COACH_CONTEXT,
    normalizeProfileSignalItem,
    inferProfileSignalLocally,
    extractLifeLoadTexts,
    syncGoalBlockWeek,
    computeAthleteBiometrics,
    computeReadinessScore,
    compileAthleteAnalytics,
    getSupabaseClient,
    initAuth,
    getSession,
    getCurrentUser,
    isAuthenticated,
    isAuthReady,
    onAuthStateChange,
    signInWithGoogle,
    signInWithEmailPassword,
    signOut,
    readJson,
    writeJson,
    markRecordDeleted,
    hydrateUserFromCloud,
    syncCoachContextToCloud,
    getLiftPreferences,
    setLiftPreference,
    getThinMuscles,
    syncSharedGeminiKeyToCloud,
    syncTrainerDirectivesToCloud,
    syncCorrelationCacheToCloud,
    syncTrainerReviewsToCloud,
    syncLogsToCloud,
    syncCustomCatalogItemToCloud,
    pushAllToCloud,
    uploadCatalogImage,
    notifyFrames
  };
})(window);
