// Basement Lab · Shared Pure Coaching & Programming Engine (basement-engine.js)
// Single authoritative source for circuit synthesis, effort/deload gameplan,
// cardio prescriptions, redline guards, and directive normalization across modules.
(function (global) {
  'use strict';

  const LIFT_NAME_ALIASES = {
    'Weighted Wall Tibialis Raise': 'Wall Tibialis Raise',
    'Dumbbell Romanian Deadlift (RDL)': 'Dumbbell Romanian Deadlift'
  };

  function resolveCanonicalLiftName(name) {
    const clean = String(name || '').trim();
    return LIFT_NAME_ALIASES[clean] || clean;
  }

  // ---------------------------------------------------------------------------
  // Circuit safety: lift identity, back protection & next-session avoid list
  // ---------------------------------------------------------------------------
  const BACK_FLAG_DAYS = 5;

  // Same physical lift under any catalog/legacy name -> one comparison key.
  const EXTRA_IDENTITY_ALIASES = {
    'Single-Leg Dumbbell RDL': 'Dumbbell Single-Leg Romanian Deadlift',
    'Dumbbell Lateral Raise': 'Dumbbell Standing Lateral Raise',
    'Squeeze Press (Crush Press)': 'Dumbbell Squeeze Press',
    'Close-Grip Dumbbell Press': 'Dumbbell Close-Grip Press',
    'Lean-Away DB Lateral Raise': 'Dumbbell Lean-Away Lateral Raise',
    'Side-Lying Hip Abduction (Straight-Leg Raise)': 'Bodyweight Side-Lying Hip Abduction',
    'Weighted Crunch (DB)': 'Dumbbell Weighted Crunch (Vertical Reach)',
    'Diamond Push-Up': 'Bodyweight Diamond Push-Up',
    'Pike Push-Up': 'Bodyweight Pike Push-Up',
    'Wall Sit': 'Bodyweight Wall Sit (90-Degree Isometric)',
    'Bird Dog': 'Bodyweight Bird-Dog (3-Second Hold)',
    'Hollow Body Hold': 'Bodyweight Hollow-Body Hold',
    'Band Face Pull': 'Band Face Pull (with External Rotation)',
    'Band Chest Press': 'Band Chest Press (Anchored Behind)',
    'Banded Glute Bridge': 'Band Glute Bridge (Mini-Band Above Knees)',
    'Band Pallof Press': 'Band Pallof Press (Anti-Rotation)'
  };
  function liftIdentity(name) {
    let clean = String(name || '').trim();
    const maps = [EXTRA_IDENTITY_ALIASES, LIFT_NAME_ALIASES, global.BasementExercises?.NAME_ALIASES || {}];
    for (let hop = 0; hop < 4; hop++) {
      const next = maps.map((m) => m[clean]).find(Boolean);
      if (!next || next === clean) break;
      clean = next;
    }
    return clean.toLowerCase();
  }

  // Unsupported hinges and rows that load the lower back.
  function isSpineLoadingLift(name) {
    return /deadlift|\brdls?\b|good morning|bent-over|renegade|deadstop|swing|meadows|band pull-through/i.test(String(name || ''));
  }

  // True when the athlete's own words describe lower-back discomfort.
  function detectBackFlag(text) {
    const low = String(text || '').toLowerCase().replace(/[\u2018\u2019]/g, "'")
      .replace(/upper back|back squats?|back[- ]to[- ]back|(?:get|got|getting|go|going|come|coming|came|be|been|am|i'm|welcome) back/g, ' ');
    const area = "(?:\\bback(?:'s)?\\b|lumbar|\\bspine\\b|buttock)";
    const feel = '(?:tight|stiff|sore|pain|ache|aching|hurt|strain|tweak|spasm|fatigue|tired|brutal|worked out|compensat|injur|too much|too heavy)';
    // Drop negated feelings ("wasn't too tight", "no pain") before matching.
    const cleaned = low.replace(new RegExp("(?:\\bnot|\\bno|n't|\\bwithout)\\s+(?:\\w+\\s+){0,2}?" + feel + "\\w*", 'g'), ' ');
    return cleaned.split(/[.!?;\n]/).some((s) =>
      new RegExp(area + '.{0,120}' + feel).test(s) || new RegExp(feel + '.{0,60}' + area).test(s));
  }

  function resolveBackProtection({ ctx, notes = [], todayIso = '' }) {
    const injury = (ctx?.activeTemporaryInjuries || []).find((i) =>
      i && i.region === 'lower_back' && (!i.expiresAt || i.expiresAt >= todayIso));
    if (injury) return { active: true, reason: `active injury: ${injury.name || 'lower back'}` };
    if (getZoneSorenessLevel(ctx, 'posterior') >= 2) {
      return { active: true, reason: 'hamstrings & glutes marked sore today' };
    }
    const cut = new Date(todayIso + 'T12:00:00');
    cut.setDate(cut.getDate() - BACK_FLAG_DAYS);
    const cutIso = `${cut.getFullYear()}-${String(cut.getMonth() + 1).padStart(2, '0')}-${String(cut.getDate()).padStart(2, '0')}`;
    const flagged = (notes || [])
      .filter((n) => n && (n.date || '') >= cutIso && (n.date || '') <= todayIso && detectBackFlag(n.transcript))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    return flagged
      ? { active: true, reason: `you mentioned back discomfort on ${flagged.date}` }
      : { active: false, reason: '' };
  }

  // Rotating, high-shear or loaded overhead shoulder paths that aggravate bone spurs and impingement.
  function isShoulderRiskLift(name) {
    return /arnold|upright row|\bdips?\b|pike push|handstand|overhead.*press\b|(?:shoulder|push|military|\bz)[- ]press\b|thruster|\blu raise/i.test(String(name || ''));
  }

  function resolveShoulderProtection({ ctx, todayIso = '' }) {
    const signals = [
      ...(ctx?.chronicGuardrails || []).filter((g) => g && g.active !== false),
      ...(ctx?.activeTemporaryInjuries || []).filter((i) =>
        i && i.active !== false && (!i.expiresAt || i.expiresAt >= todayIso))
    ];
    const hit = signals.find((s) => {
      const text = (typeof s === 'string' ? s : `${s.label || s.name || ''} ${s.rawNote || ''} ${s.region || ''}`).toLowerCase();
      return s.coachingRule === 'shoulder_capsule_protection'
        || /shoulder|rotator|\bac joint/.test(text)
        || (/impingement/.test(text) && !/hip|ankle/.test(text));
    });
    return hit
      ? { active: true, reason: typeof hit === 'string' ? hit : (hit.label || hit.name || 'shoulder issue') }
      : { active: false, reason: '' };
  }

  // Lifts that load an injured joint. Pain-free options (bridges, band rows, floor
  // press, dead bugs) stay open so a full circuit can still be built.
  const JOINT_RULES = {
    knee: {
      label: 'knee',
      injury: /squat|lunge|step-up|wall sit|push press|thruster|leg extension|half-kneeling|copenhagen|pistol|skater|\bhops?\b|jump|burpee|sliding|hamstring curl|mountain climber/i,
      // A lasting knee note limits deep or single-leg bending but keeps two-leg squats
      chronic: /lunge|split squat|step-up|cyclist|heel-elevated|cossack|pistol|wall sit|jump|burpee/i,
      text: /knee|patell|meniscus/i
    },
    hip: {
      label: 'hip',
      injury: /squat|lunge|step-up|wall sit|push press|thruster|kickback|pistol|skater|\bhops?\b|deadlift|\brdls?\b|good morning|thrust|single-leg glute bridge|dumbbell glute bridge|swing|pull-through|clamshell|abduction|adduction|copenhagen|monster walk|lateral walk|hip flexor|psoas|mountain climber|jump|burpee|sliding|hamstring curl/i,
      text: /\bhips?\b|groin|hamstring/i
    },
    ankle: {
      label: 'ankle or lower leg',
      injury: /calf|plantarflexion|dorsiflexion|tibialis|squat|lunge|step-up|single-leg (?:romanian|rdl|deadlift)|b-stance|push press|thruster|carry|monster walk|lateral walk|\bmarch\b.*psoas|standing hip flexor|mountain climber|pistol|skater|\bhops?\b|jump|burpee/i,
      text: /ankle|foot|heel|shin|calf|calves|achilles|plantar/i
    },
    elbow_wrist: {
      label: 'elbow or wrist',
      injury: /(?:biceps|hammer|concentration|zottman|preacher|incline|supinated|reverse) curl|triceps|skull|push-up|\bdips?\b|renegade|upright row|carry|plank pull|mountain climber|inverted row|^(?!.*(?:floor press|pallof|calf press|band chest press)).*\bpress\b/i,
      text: /elbow|wrist|forearm/i
    }
  };
  JOINT_RULES.elbow_wrist.chronic = JOINT_RULES.elbow_wrist.injury;

  // Active injuries to the knee, hip, ankle or elbow/wrist, plus lasting knee and
  // elbow/wrist guardrails. Shin or calf guardrails are left out on purpose: they
  // call for more lower-leg work, not less. Back and shoulders have their own rules.
  function resolveJointProtection({ ctx, todayIso = '' }) {
    const out = [];
    (ctx?.activeTemporaryInjuries || []).forEach((i) => {
      if (!i || i.active === false || (i.expiresAt && i.expiresAt < todayIso)) return;
      const name = typeof i === 'string' ? i : (i.name || '');
      const where = (typeof i === 'object' && String(i.region || '').replace(/_/g, ' ')) || name;
      const joint = Object.keys(JOINT_RULES).find((k) => JOINT_RULES[k].text.test(where));
      if (joint) out.push({ joint, level: 'injury', reason: name || `${JOINT_RULES[joint].label} injury` });
    });
    (ctx?.chronicGuardrails || []).forEach((g) => {
      if (!g || g.active === false) return;
      const label = typeof g === 'string' ? g : (g.label || '');
      const text = typeof g === 'string' ? g : `${label} ${g.rawNote || ''}`;
      Object.keys(JOINT_RULES).forEach((joint) => {
        if (JOINT_RULES[joint].chronic && JOINT_RULES[joint].text.test(text)) {
          out.push({ joint, level: 'chronic', reason: label || JOINT_RULES[joint].label });
        }
      });
    });
    return out;
  }

  function getJointRisk(name, jointProtection = []) {
    return (jointProtection || []).find((p) => JOINT_RULES[p.joint]?.[p.level]?.test(String(name || ''))) || null;
  }

  // Queue entries the app added itself (dated in autoInjectAddedOn) lapse after this
  // many days without lifting. Undated entries came from a debrief and are kept.
  const AUTO_QUEUE_EXPIRY_DAYS = 5;
  function getActiveQueue({ directives, logs = [], todayIso = '' }) {
    const queue = Array.isArray(directives?.autoInjectLifts) ? directives.autoInjectLifts : [];
    const addedOn = directives?.autoInjectAddedOn || {};
    const liftDates = [...new Set((logs || []).map((l) => l?.date).filter((d) => d && d < todayIso))].sort();
    return queue.filter((name) => {
      const added = addedOn[name];
      if (!added) return true;
      // Any long break since it was added expires it for good, even after lifting resumes
      const days = [added, ...liftDates.filter((d) => d > added), todayIso];
      return days.every((d, i) => !i || (new Date(d) - new Date(days[i - 1])) / 86400000 < AUTO_QUEUE_EXPIRY_DAYS);
    });
  }

  // "Avoid next session" entries lapse once a lifting session after the date they
  // were added is done. Undated (pre-v27) entries stay in force until re-dated.
  function getActiveAvoidLifts({ directives, logs = [], todayIso = '' }) {
    const list = Array.isArray(directives?.avoidLiftsNextSession) ? directives.avoidLiftsNextSession : [];
    const dates = directives?.avoidLiftDates || {};
    return list.filter((name) => {
      const added = dates[name];
      return !added || !(logs || []).some((l) => l && l.date > added && l.date < todayIso);
    });
  }

  function getBlockedLiftReason(name, { banned = [], avoid = [], backProtection = null, shoulderProtection = null, jointProtection = [] } = {}) {
    const id = liftIdentity(name);
    if ([...banned].some((b) => liftIdentity(b) === id)) return 'banned in your preferences';
    if (avoid.some((a) => liftIdentity(a) === id)) return 'on the avoid list from your last debrief';
    if (backProtection?.active && isSpineLoadingLift(name)) return `lower-back protection (${backProtection.reason})`;
    if (shoulderProtection?.active && isShoulderRiskLift(name)) return `shoulder protection (${shoulderProtection.reason})`;
    const joint = getJointRisk(name, jointProtection);
    if (joint) return `${JOINT_RULES[joint.joint].label} protection (${joint.reason})`;
    return '';
  }

  function getLiftWeightCap(caps, name) {
    const id = liftIdentity(name);
    const vals = Object.entries(caps || {})
      .filter(([k, v]) => liftIdentity(k) === id && Number(v) > 0)
      .map(([, v]) => Number(v));
    return vals.length ? Math.min(...vals) : null;
  }

  // Most recent history for a lift, whichever of its names it was logged under.
  function findExerciseModel(exerciseModels, name) {
    const id = liftIdentity(name);
    return Object.values(exerciseModels || {})
      .filter((m) => m && liftIdentity(m.exercise) === id)
      .sort((a, b) => String(b.lastDate || '').localeCompare(String(a.lastDate || '')))[0];
  }

  // Oldest-to-newest order for strength logs. Ids carry the save time
  // ('log-<ms>' or 'm-<ms>-<n>'), which orders sets within one day.
  function compareLogOrder(a, b) {
    const byDate = String(a.date || '').localeCompare(String(b.date || ''));
    if (byDate) return byDate;
    const [, msA = 0, nA = 0] = /-(\d{13})(?:-(\d+))?/.exec(a.id || '') || [];
    const [, msB = 0, nB = 0] = /-(\d{13})(?:-(\d+))?/.exec(b.id || '') || [];
    return msA - msB || nA - nB;
  }

  // Stamped on every logged set. Bump it with each build that changes coaching rules.
  const APP_VERSION = 'v27.1';

  // How a prescription compares with the last working set of the same lift.
  function describeLoadBasis({ weight, reps, last, capped = false }) {
    if (capped) return 'capped';
    if (!last) return 'first_time';
    const diff = (Number(weight) || 0) - (Number(last.lastWeight) || 0);
    if (diff > 0) return 'added_weight';
    if (diff < 0) return 'reduced';
    return Number(reps) > Number(last.lastReps) ? 'built_reps' : 'held';
  }

  // Why a lift and its load were prescribed, copied from the station onto a logged set.
  function getDecisionTags(st) {
    return {
      decisionBasis: st?.decisionBasis || null,
      basisDetail: st?.basisDetail || null,
      loadBasis: st?.loadBasis || null,
      appVersion: APP_VERSION
    };
  }

  const MAX_QUEUED_PER_CIRCUIT = 3;
  const MAX_STATIONS = 7;

  function circuitSlot(name, category) {
    if (category !== 'Lower') return category;
    if (/squat|lunge|step-up/i.test(name)) return 'Lower knee';
    if (/rdl|deadlift|bridge|thrust/i.test(name)) return 'Lower hinge';
    return 'Lower accessory';
  }

  // Works queued lifts (oldest first) into a circuit: each takes over the station
  // that trains the same slot, or fills the 7th station. The rest stay queued.
  function placeQueuedLifts(stations, { queue = [], makeStation, isHeld = () => false }) {
    const out = (stations || []).slice();
    const queuedIds = new Set(queue.map(liftIdentity));
    let placed = out.filter((s) => queuedIds.has(liftIdentity(s.name))).length;
    queue.forEach((name) => {
      if (placed >= MAX_QUEUED_PER_CIRCUIT || isHeld(name)) return;
      if (out.some((s) => liftIdentity(s.name) === liftIdentity(name))) return;
      const station = makeStation(name);
      const slot = circuitSlot(station.name, station.category);
      const at = out.findIndex((s) => !queuedIds.has(liftIdentity(s.name)) && circuitSlot(s.name, s.category) === slot);
      if (at >= 0) out[at] = station;
      else if (out.length < MAX_STATIONS) out.push(station);
      else return;
      placed += 1;
    });
    return out;
  }

  // Final gate for any generated circuit: swap blocked lifts for safe stand-ins,
  // drop duplicates of the same lift, and clamp to debrief weight caps.
  function applyCircuitSafety(stations, { rules, caps = {}, substitutes = [] }) {
    const used = new Set();
    const out = [];
    const swaps = [];
    const usable = (s) => s && !getBlockedLiftReason(s.name, rules) && !used.has(liftIdentity(s.name));
    const requested = new Set((stations || []).map((s) => liftIdentity(s.name)));
    (stations || []).forEach((st) => {
      const why = getBlockedLiftReason(st.name, rules);
      let pick = st;
      if (why) {
        const spare = substitutes.filter((s) => usable(s) && !requested.has(liftIdentity(s.name)));
        const alt = spare.find((s) => s.category === st.category) || spare[0];
        swaps.push({ from: st.name, to: alt ? alt.name : null, why });
        if (!alt) return;
        pick = { ...alt, reason: `Replaced ${st.name}: ${why}.`, decisionBasis: 'safety_swap', basisDetail: `Replaced ${st.name}: ${why}` };
      } else if (!usable(st)) {
        return;
      }
      used.add(liftIdentity(pick.name));
      const cap = getLiftWeightCap(caps, pick.name);
      out.push(cap !== null && Number(pick.plannedWeight) > cap
        ? { ...pick, prescribedWeight: cap, plannedWeight: cap, weight: cap, loadBasis: 'capped' }
        : pick);
    });
    return { stations: out, swaps };
  }

  function computeAthleteBiometricsFromCtx(ctx, todayIso = '') {
    if (global.BasementDB && typeof global.BasementDB.computeAthleteBiometrics === 'function') {
      return global.BasementDB.computeAthleteBiometrics(ctx, todayIso);
    }
    const rawSex = String(ctx?.sex || '').trim().toLowerCase();
    const sex = (rawSex === 'female' || rawSex === 'f') ? 'female' : ((rawSex === 'male' || rawSex === 'm') ? 'male' : null);
    let age = null;
    if (ctx?.birthDate) {
      const dob = new Date(String(ctx.birthDate) + 'T12:00:00');
      const ref = todayIso ? new Date(todayIso + 'T12:00:00') : new Date();
      if (!Number.isNaN(dob.getTime())) {
        let yrs = ref.getFullYear() - dob.getFullYear();
        const m = ref.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && ref.getDate() < dob.getDate())) yrs--;
        if (yrs > 0 && yrs < 115) age = yrs;
      }
    }
    const weightLbs = Number(ctx?.weightLbs) > 0 ? Number(ctx.weightLbs) : null;
    const heightFeet = Number(ctx?.heightFeet) > 0 ? Number(ctx.heightFeet) : null;
    const heightInches = ctx?.heightInches != null ? Number(ctx.heightInches) || 0 : 0;
    const parts = [];
    if (age != null) parts.push(`${age}yo`);
    if (sex) parts.push(sex);
    if (heightFeet) parts.push(`${heightFeet}'${heightInches}"`);
    if (weightLbs) parts.push(`${weightLbs} lb`);
    return {
      sex,
      age,
      weightLbs,
      heightFeet,
      heightInches,
      ageTier: age != null && age >= 60 ? 'masters_60_plus' : (age != null && age >= 40 ? 'masters_40_plus' : 'adult'),
      longevityNotes: [],
      descriptor: parts.length ? parts.join(', ') : 'home-gym athlete'
    };
  }

  // First-time reference weight (185 lb man) for small shoulder and arm lifts, else null.
  function getSmallLiftStartWeight(liftName) {
    const name = String(liftName || '').toLowerCase();
    if (/lateral raise|front raise|lu raise|y-raise|trap-3|rear delt|external rotation|internal rotation|kickback|wrist/.test(name) && !/glute/.test(name)) return 10;
    if (/(?<!leg |hamstring )curl(?!-)|skull ?crusher|triceps extension/.test(name)) return 15;
    return null;
  }

  function computeColdStartPrescription({ liftName, meta, ctx, todayIso = '' }) {
    const bio = computeAthleteBiometricsFromCtx(ctx, todayIso);
    const equip = meta?.equipment || 'Dumbbell';
    const cat = String(meta?.category || '').toLowerCase();
    const nameLow = String(liftName || '').toLowerCase();
    const baseReps = Number(meta?.reps) || 12;

    if (equip !== 'Dumbbell' || Number(meta?.weight) === 0) {
      const repsAdj = (bio.age != null && bio.age >= 40) ? Math.max(8, baseReps) : baseReps;
      return {
        weight: 0,
        reps: repsAdj,
        rationale: `Bodyweight/Band baseline calibrated for ${bio.descriptor}`
      };
    }

    // Reference baseline is a 185 lb adult male; scale smoothly by bodyweight & sex-specific upper/lower ratios
    const refWeight = 185;
    const bw = bio.weightLbs || (bio.sex === 'female' ? 135 : 185);
    const bwRatio = Math.max(0.55, Math.min(1.35, bw / refWeight));

    const smallStart = getSmallLiftStartWeight(liftName);
    const isUpperIso = smallStart !== null;
    const isUpperCompound = !isUpperIso && (cat.includes('upper') || cat.includes('shoulder') || /bench|press|row|fly|pullover/.test(nameLow));
    const isLowerHeavy = /squat|rdl|deadlift|lunge|split squat|step-up|thrust|calf/.test(nameLow) || cat.includes('lower') || cat.includes('calves');

    let sexFactor = 1.0;
    if (bio.sex === 'female') {
      sexFactor = isUpperIso ? 0.62 : (isUpperCompound ? 0.68 : 0.82);
    } else if (bio.sex === 'male') {
      sexFactor = 1.0;
    } else {
      // Unset sex: use conservative midpoint scaled by bodyweight
      sexFactor = isUpperIso ? 0.80 : (isUpperCompound ? 0.85 : 0.92);
    }

    // Age 40+ conservative starting ramp (start ~10% lighter on Day 1 to protect tendons before RPE feedback)
    const ageFactor = (bio.age != null && bio.age >= 60) ? 0.82 : ((bio.age != null && bio.age >= 40) ? 0.90 : 1.0);

    const catalogRef = Math.min(smallStart ?? 50, Math.max(5, Number(meta?.weight) || 25));
    const rawScaled = catalogRef * bwRatio * sexFactor * ageFactor;

    // Snap to clean home-gym dumbbell increments (2.5 lb up to 15 lb, 5 lb above 15 lb)
    let snapped = rawScaled <= 15
      ? Math.round(rawScaled / 2.5) * 2.5
      : Math.round(rawScaled / 5) * 5;

    const minFloor = isUpperIso ? 5 : (isLowerHeavy ? 10 : 8);
    snapped = Math.max(minFloor, Math.min(smallStart === null ? 50 : 15, snapped));

    // Masters 40+ favors controlled 10-12 rep hypertrophy/tendon-friendly range over low-rep heavy grinding
    const targetReps = (bio.age != null && bio.age >= 40 && baseReps < 10) ? 10 : baseReps;

    return {
      weight: snapped,
      reps: targetReps,
      rationale: `Calibrated cold-start (${snapped} lb × ${targetReps}) for ${bio.descriptor}`
    };
  }

  function normalizeMesocyclePhase(rawPhase) {
    const rawStr = typeof rawPhase === 'string'
      ? rawPhase.toLowerCase()
      : String(rawPhase?.id || rawPhase?.label || 'accumulation').toLowerCase();
    if (rawStr.includes('deload')) {
      return { id: 'deload', shortLabel: 'Deload Week', label: 'Deload Phase', rounds: 2, targetRpe: '7.0' };
    }
    if (rawStr.includes('intensif') || rawStr.includes('push')) {
      return { id: 'intensification', shortLabel: 'Wk 4-7: Push', label: 'Intensification Phase', rounds: 3, targetRpe: '8.0–8.5' };
    }
    return { id: 'accumulation', shortLabel: 'Wk 1-3: Base', label: 'Accumulation Phase', rounds: 3, targetRpe: '7.5–8.0' };
  }

  function parseTrainerDirectives(rawDirectives) {
    const parsed = rawDirectives && typeof rawDirectives === 'object' ? rawDirectives : {};
    const prose = parsed.coachTakeSummary || parsed.coachTake || '';
    const storedCap = typeof parsed.targetRpeCap === 'number' && !Number.isNaN(parsed.targetRpeCap)
      ? Number(parsed.targetRpeCap)
      : (typeof parsed.targetRpe === 'number' && !Number.isNaN(parsed.targetRpe) ? Number(parsed.targetRpe) : null);
    return {
      ...parsed,
      targetRpeCap: storedCap,
      hasActiveRpeCap: storedCap !== null && storedCap < 8.0,
      coachTakeSummary: prose,
      recoveryFocus: parsed.recoveryFocus || '',
      cardioSwapDirective: parsed.cardioSwapDirective || '',
      autoInjectLifts: (Array.isArray(parsed.autoInjectLifts) ? parsed.autoInjectLifts : [])
        .filter((n, i, all) => n && all.findIndex((x) => liftIdentity(x) === liftIdentity(n)) === i)
    };
  }

  function getZoneSorenessLevel(ctx, zoneKey) {
    const map = (ctx && ctx.sorenessMap) || {};
    const labelMap = {
      quads: 'Quads',
      posterior: 'Hamstrings & Glutes',
      calves: 'Calves & Shins',
      chest: 'Chest & Front Delts',
      back: 'Lats & Upper Back',
      shoulders_arms: 'Side Delts & Arms'
    };
    const raw = map[zoneKey] !== undefined ? map[zoneKey] : map[labelMap[zoneKey]];
    if (raw === 2 || raw === 'Sore ⊘') return 2;
    if (raw === 1 || raw === 'Tight') return 1;
    return 0;
  }

  function buildSessionEffortGameplan({ ctx, directives, compiledModel, recent7dSetsCount = 0 }) {
    const phase = normalizeMesocyclePhase(ctx?.mesocyclePhase);
    const sleep = ctx?.sleepHours != null ? Number(ctx.sleepHours) : Number(ctx?.dailyBiometrics?.sleepHours ?? 7.5);
    const highStress = (ctx?.externalLifeLoads || []).some((x) => {
      const txt = typeof x === 'string' ? x : `${x?.label || ''} ${x?.signalSummary || ''} ${x?.coachingRule || ''}`;
      return /stress|exhaust|poor sleep|cns_stress/i.test(txt);
    });
    const avgRpe7 = Number(compiledModel?.fatigue?.avgRpe7d ?? 8.0);
    const trainerCap = directives?.targetRpeCap != null && Number(directives.targetRpeCap) < 8.0
      ? Number(directives.targetRpeCap)
      : null;
    const trainerFocus = directives?.recoveryFocus || '';
    const forceDeload = Boolean(compiledModel?.fatigue?.shouldAutoDeload) || phase.id === 'deload';
    const bio = computeAthleteBiometricsFromCtx(ctx);
    const isMasters40 = bio.age != null && bio.age >= 40;

    if (trainerCap !== null && !forceDeload) {
      const capStr = trainerCap.toFixed(1);
      const rirStr = trainerCap <= 7.0 ? 'Leave ~3 Reps in Tank' : 'Leave ~2–3 Reps in Tank';
      const focusSuffix = trainerFocus ? ` (${trainerFocus})` : '';
      return {
        baseRpe: capStr,
        headlineRpe: `RPE ${capStr}`,
        shortRir: rirStr,
        coachingDirective: `Pro Trainer Recovery Cap Active${focusSuffix}: Strictly cap all lifts at RPE ${capStr} this week—focus on crisp 3s lowering tempo and clean mechanics rather than pushing toward failure.`
      };
    }

    if (forceDeload) {
      const reasonText = compiledModel?.fatigue?.deloadReasonSummary
        ? `Auto-Deload (${compiledModel.fatigue.deloadReasonSummary}): `
        : 'Deload Week Active: ';
      return {
        baseRpe: '7.0',
        headlineRpe: 'RPE 7.0',
        shortRir: 'Leave ~3 Reps in Tank',
        coachingDirective: `${reasonText}2 rounds & RPE 7.0 cap—stop every set with ~3 crisp reps in reserve to flush joints and restore readiness.`
      };
    }

    if (sleep < 6.5 || highStress || (recent7dSetsCount >= 4 && avgRpe7 >= 8.9)) {
      return {
        baseRpe: '7.5',
        headlineRpe: 'RPE 7.5',
        shortRir: 'Leave ~2–3 Reps in Tank',
        coachingDirective: avgRpe7 >= 8.9
          ? `Pro Trainer Recovery Guard (7d Avg RPE ${avgRpe7}): Capped today at RPE 7.5 so your tendons and CNS recover and supercompensate.`
          : 'Recovery Cap Active: Focus on crisp 3s lowering tempo and stop 2–3 reps shy of failure to protect your CNS.'
      };
    }

    if (phase.id === 'intensification' || (recent7dSetsCount >= 4 && avgRpe7 < 7.4)) {
      return {
        baseRpe: '8.5',
        headlineRpe: 'RPE 8.5',
        shortRir: 'Leave ~1–2 Reps in Tank',
        coachingDirective: avgRpe7 < 7.4
          ? `Pro Trainer Stimulus Boost (7d Avg RPE ${avgRpe7} was light): Push today's sets to RPE 8.5 with a strict 3s lower + 2s pause to spark growth.`
          : 'Intensification Push: Push sets to 1–2 reps in reserve with strict 3-second negatives and a 2-second bottom pause.'
      };
    }

    return {
      baseRpe: '8.0',
      headlineRpe: 'RPE 8.0',
      shortRir: 'Leave ~2 Reps in Tank',
      coachingDirective: isMasters40
        ? `Base Accumulation (${bio.age}yo Longevity Pace): Aim for RPE 8.0 (leave ~2 clean reps in reserve) with strict 3s lowering to protect tendons and joints.`
        : 'Base Accumulation: Aim for RPE 8.0 (stop when you could do ~2 more clean reps with zero form breakdown).'
    };
  }

  function getStationEffortProfile(station, baseRpeStr) {
    const base = baseRpeStr || '8.0';
    const isCarry = /carry|walk/i.test(station?.name || '');
    const isIsoOrBand = station?.equipment === 'Band' || station?.category === 'Core';
    return {
      targetRpe: base,
      rirText: base === '7.0' ? '3 RIR' : (base === '8.5' ? '1–2 RIR' : '2 RIR'),
      shortTempo: isCarry ? 'Steady Controlled Walk' : (isIsoOrBand ? '2s Peak Squeeze' : '3s Lower + 2s Pause'),
      effortDirective: isCarry
        ? `Shoot for RPE ${base}: Walk slow and tall with level shoulders and a braced core.`
        : (isIsoOrBand
          ? `Shoot for RPE ${base}: Hold every peak contraction for a full 2 seconds without momentum.`
          : `Shoot for RPE ${base}: Control the lowering phase for 3 seconds and pause 2 seconds in the stretch.`)
    };
  }

  function buildCardioPrescription({
    modality,
    durationMins,
    ctx,
    directives,
    compiledModel,
    ranYesterday = false,
    preventBackToBackRuns = false,
    todayIso = ''
  }) {
    const dur = Math.max(10, Number(durationMins) || 30);
    const warmupMins = 3;
    const cooldownMins = 5;
    const mainMins = Math.max(5, dur - warmupMins - cooldownMins);
    const trainerCap = directives?.targetRpeCap != null && Number(directives.targetRpeCap) < 8.0
      ? Number(directives.targetRpeCap)
      : null;
    const hasSwap = Boolean(directives?.cardioSwapDirective);
    const activeInjs = (ctx?.activeTemporaryInjuries || []).filter((i) => !i.expiresAt || i.expiresAt >= todayIso);
    const hasBackOrLowerInj = activeInjs.some((i) => ['lower_back', 'ankle', 'knee', 'hip'].includes(i.region));
    const calvesOrLegsSore = getZoneSorenessLevel(ctx, 'calves') >= 2 || getZoneSorenessLevel(ctx, 'quads') >= 2 || getZoneSorenessLevel(ctx, 'posterior') >= 2;
    const avgRpe7 = Number(compiledModel?.fatigue?.avgRpe7d ?? 8.0);
    const forceDeload = Boolean(compiledModel?.fatigue?.shouldAutoDeload);
    const bio = computeAthleteBiometricsFromCtx(ctx, todayIso);
    const isMasters40 = bio.age != null && bio.age >= 40;
    const isHeavierRunner = (bio.weightLbs || 0) >= 210;

    if (modality === 'pilates_yoga') {
      const isRestorative = hasSwap || forceDeload || (trainerCap !== null && trainerCap <= 7.0) || calvesOrLegsSore || hasBackOrLowerInj || avgRpe7 >= 8.8;
      const rpeLabel = isRestorative ? 'RPE 6.0–6.5' : 'RPE 7.0–7.5';
      const goalLow = `${ctx?.primaryGoal?.title || ''} ${ctx?.secondaryGoal?.title || ''}`.toLowerCase();
      const focusStyle = isRestorative
        ? 'Restorative Mobility & Decompression Flow'
        : (/core|pilates|abs|posture/.test(goalLow) ? 'Core Control & Pelvic Stability Pilates' : 'Dynamic Pilates & Flow Yoga');
      return {
        intentMode: isRestorative ? 'restorative_flow' : 'pilates_yoga_flow',
        durationMins: dur,
        targetRpe: rpeLabel,
        sessionHeadline: `★ AI PRESCRIPTION: ${dur}-MIN ${focusStyle.toUpperCase()}`,
        paceIntentGuidance: isRestorative
          ? `Spend ${dur} minutes on low-stress breathwork, thoracic/hip mobility, and gentle core control (${rpeLabel}) to decompress joints and restore readiness.`
          : `Spend ${dur} minutes building deep core stability, pelvic control, and full-range joint mobility (${rpeLabel})—prioritize slow breath-led control over speed.`,
        blocks: [
          { phase: '1. Breathwork & Pelvic Neutral Setup', mins: `${warmupMins} min`, cue: 'Lateral ribcage breathing, pelvic tilts, and spinal articulation.' },
          { phase: '2. Deep Core & Stabilization Series', mins: '8 min', cue: isRestorative ? 'Gentle dead-bug marches, bird-dogs, and segmental bridges.' : 'Hundred prep, single-leg stretch, side-lying leg series, and plank holds.' },
          { phase: '3. Hip, Thoracic & Spine Mobility Flow', mins: `${Math.max(5, mainMins - 8)} min`, cue: isRestorative ? `Slow 90/90 hip switches, cat-cow, and thoracic thread-the-needle (${rpeLabel}).` : `Controlled flow transitions, spinal rotation, and single-leg balance (${rpeLabel}).` },
          { phase: '4. Parasympathetic Cooldown', mins: `${cooldownMins} min`, cue: 'Supine hamstring/hip release and 4-6 slow nasal breaths.' }
        ]
      };
    }

    if (modality === 'row') {
      const isRecoveryRow = hasSwap || forceDeload || (trainerCap !== null && trainerCap <= 7.0) || avgRpe7 >= 8.8;
      const rpeLabel = isRecoveryRow ? 'RPE 6.5–7.0' : 'RPE 7.5–8.0';
      return {
        intentMode: isRecoveryRow ? 'recovery_row' : 'steady_row',
        durationMins: dur,
        targetRpe: rpeLabel,
        sessionHeadline: `★ AI PRESCRIPTION: ${dur}-MIN ${isRecoveryRow ? 'LOW-STRESS RECOVERY ROW' : 'AEROBIC POWER ROW'}`,
        paceIntentGuidance: isRecoveryRow
          ? `Spend ${dur} minutes at a smooth, relaxed stroke rate (18–20 SPM, ${rpeLabel}) to flush soreness and boost blood flow without taxing your nervous system.`
          : `Spend ${dur} minutes building aerobic capacity (${rpeLabel})—let stroke power and duration drive the stimulus rather than chasing a fixed distance.`,
        blocks: [
          { phase: '1. Step 0 Mobility Warm-Up', mins: `${warmupMins} min`, cue: 'Hip Flexor + Thoracic Lat Opener before sitting on erg.' },
          { phase: '2. Pick-Drill & Easy Cruise', mins: '5 min', cue: '18–20 SPM focusing on Legs → Body → Arms sequence.' },
          { phase: isRecoveryRow ? '3. Steady Zone-2 Flush' : '3. Main Aerobic Power Pyramids', mins: `${Math.max(5, mainMins - 5)} min`, cue: isRecoveryRow ? `Smooth 20 SPM conversational rhythm at ${rpeLabel}.` : 'Alternate 3 min @ 22 SPM (RPE 7.5) with 2 min @ 24–26 SPM (RPE 8.0).' },
          { phase: '4. Easy Cooldown & Breath Flush', mins: `${cooldownMins} min`, cue: 'Light 18 SPM paddle; let heart rate drop below 120 bpm.' }
        ]
      };
    }

    const shouldWalk = hasSwap || forceDeload || hasBackOrLowerInj || calvesOrLegsSore || (ranYesterday && preventBackToBackRuns) || (trainerCap !== null && trainerCap <= 7.0);
    const isTempoRun = !shouldWalk && avgRpe7 < 7.6 && (Number(ctx?.readinessScore) || 90) >= 85;

    if (shouldWalk) {
      const safeIncline = activeInjs.some((i) => i.region === 'lower_back') ? '0.5–1.0%' : '1.5–2.5%';
      return {
        intentMode: 'walk',
        durationMins: dur,
        targetRpe: 'RPE 6.0–6.5',
        sessionHeadline: `★ AI PRESCRIPTION: ${dur}-MIN RECOVERY WALK (ZERO RUNNING IMPACT)`,
        paceIntentGuidance: `Because you have active fatigue, soreness, or a recovery cap, spend ${dur} minutes on a brisk, controlled walk (${safeIncline} incline, RPE 6.0–6.5). Focus on time on feet and rhythmic breathing—no need to hit a mileage target.`,
        blocks: [
          { phase: '1. Step 0 Tibialis & Hip Prep', mins: `${warmupMins} min`, cue: 'Gentle ankle circles & hip flexor opener before stepping on belt.' },
          { phase: '2. Easy Settling Walk', mins: '5 min', cue: 'Relaxed posture, smooth heel-to-toe roll at 0.5% incline.' },
          { phase: '3. Brisk Aerobic Walk', mins: `${Math.max(5, mainMins - 5)} min`, cue: `Steady brisk walking cadence at ${safeIncline} incline (RPE 6.0–6.5, nasal breathing).` },
          { phase: '4. Easy Cooldown', mins: `${cooldownMins} min`, cue: 'Gradual pace drop + calf and hip decompression.' }
        ]
      };
    }

    if (isTempoRun) {
      return {
        intentMode: 'tempo_run',
        durationMins: dur,
        targetRpe: 'RPE 8.0–8.5',
        sessionHeadline: `★ AI PRESCRIPTION: ${dur}-MIN TEMPO / PROGRESSION RUN`,
        paceIntentGuidance: `Your readiness is high and recent RPE has room to push—use your ${dur}-minute window for a faster tempo effort (RPE 8.0–8.5 at ≤1.5% incline). Cover whatever distance your tempo pace yields in ${dur} minutes.`,
        blocks: [
          { phase: '1. Step 0 Tibialis & Ankle Prep', mins: `${warmupMins} min`, cue: 'Wall Tibialis raises + ankle glides before stepping on belt.' },
          { phase: '2. Progressive Warm-Up Jog', mins: '5 min', cue: 'Easy conversational jog building into rhythm at 1.0% incline.' },
          { phase: '3. Tempo Cruise Intervals', mins: `${Math.max(5, mainMins - 5)} min`, cue: 'Alternate 4 min brisk tempo effort (RPE 8.0–8.5) with 1 min steady jog recovery.' },
          { phase: '4. Walk / Slow Jog Cooldown', mins: `${cooldownMins} min`, cue: 'Gradual pace drop + calf/hip flexor decompression.' }
        ]
      };
    }

    return {
      intentMode: 'steady_run',
      durationMins: dur,
      targetRpe: 'RPE 7.5',
      sessionHeadline: `★ AI PRESCRIPTION: ${dur}-MIN STEADY AEROBIC RUN / WALK`,
      paceIntentGuidance: `Use your ${dur}-minute window for a steady Zone-2 aerobic effort (RPE 7.5, ≤1.5% incline)—run at a smooth ~170 SPM cadence${isHeavierRunner || isMasters40 ? ` (quick light steps protect calves & joints${bio.weightLbs ? ` at ${bio.weightLbs} lb` : ''})` : ''} or mix walk breaks so effort stays controlled for the full ${dur} minutes.`,
      blocks: [
        { phase: '1. Step 0 Tibialis & Ankle Prep', mins: `${warmupMins} min`, cue: 'Wall Tibialis raises + ankle glides before stepping on belt.' },
        { phase: '2. Progressive Warm-Up Jog', mins: '5 min', cue: 'Easy conversational pace at 0.5%–1.0% incline.' },
        { phase: '3. Main Aerobic Cruise (≤1.5% Incline)', mins: `${Math.max(5, mainMins - 5)} min`, cue: 'Steady rhythmic cadence (~170 SPM) keeping incline ≤1.5% to protect Achilles/shins.' },
        { phase: '4. Walk / Slow Jog Cooldown', mins: `${cooldownMins} min`, cue: 'Gradual pace drop + calf/hip flexor decompression.' }
      ]
    };
  }

  // Lifts counted toward a body region's weekly sets. The injury snapshot and the
  // warning must use the same list, or the two counts cannot be compared.
  const TOLERANCE_REGIONS = {
    lower_back: /rdl|deadlift|row|good morning|squat|thrust|bridge|superman|carry/,
    ankle: /calf|tibialis|lunge|squat|step-up/,
    knee: /squat|lunge|step-up/,
    hip: /squat|lunge|rdl|deadlift|bridge|thrust|clam|abduction|lateral walk|copenhagen/,
    shoulder: /press|raise|fly|pullover|pull-apart|face pull|rotation|push-up/,
    elbow_wrist: /curl|extension|skull ?crusher|kickback|press|row|carry/
  };

  // Lifts whose names match above but barely load that area: the bench holds the torso,
  // the weight stays light and close, or there is no weight beyond a band.
  const TOLERANCE_EXEMPT = {
    lower_back: /chest-supported|seal row|upright row|inverted row|seated row|band high row|^(?:band|banded|bodyweight)\b.*glute bridge|^(?:single-leg )?glute bridge/
  };

  function matchesToleranceRegion(name, region) {
    const re = TOLERANCE_REGIONS[region];
    const low = String(name || '').toLowerCase();
    return Boolean(re && re.test(low) && !TOLERANCE_EXEMPT[region]?.test(low));
  }

  function shiftIsoDate(iso, days) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getRegionSets(logs, region, refIso) {
    const cut = shiftIsoDate(refIso, -7);
    return (logs || []).filter((l) => l && (l.date || '') >= cut && (l.date || '') <= refIso && matchesToleranceRegion(l.exercise, region));
  }

  const isIsoDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));

  // The day an injury happened, which can be days before it was logged (`createdAt`).
  function getInjuryDate(inj, todayIso = '') {
    const happened = inj?.occurredOn;
    if (isIsoDate(happened) && (!todayIso || happened <= todayIso)) return happened;
    return inj?.createdAt || todayIso;
  }

  // Reads "yesterday", "3 days ago", "last week" or "on Monday" out of a check-in.
  function parseInjuryDate(text, todayIso) {
    const low = String(text || '').toLowerCase();
    if (/\btoday\b|this morning|just now/.test(low)) return todayIso;
    if (/\byesterday\b|last night/.test(low)) return shiftIsoDate(todayIso, -1);
    const words = { a: 1, one: 1, two: 2, 'a couple': 2, 'a couple of': 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
    const ago = low.match(/\b(\d{1,2}|a couple of|a couple|a|one|two|three|four|five|six|seven)\s+(day|week)s?\s+ago/);
    if (ago) return shiftIsoDate(todayIso, -(Number(ago[1]) || words[ago[1]]) * (ago[2] === 'week' ? 7 : 1));
    if (/\blast week\b/.test(low)) return shiftIsoDate(todayIso, -7);
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const named = low.match(new RegExp(`\\b(?:on|last|since|this past)\\s+(${days.join('|')})\\b`));
    if (named) {
      const back = (new Date(todayIso + 'T12:00:00').getDay() - days.indexOf(named[1]) + 7) % 7;
      return shiftIsoDate(todayIso, -(back || 7));
    }
    return todayIso;
  }

  const MIN_MEASURED_SETS = 4;

  // Weekly set limits learned from training-related injuries. `warnAtSets` uses only
  // injuries that followed a real week of loading (4+ sets); with less than that the
  // displayed limit is a default, not evidence, so it never triggers a warning.
  function computeToleranceBaselines({ ctx, logs = [], todayIso = '' }) {
    const out = {};
    (Array.isArray(ctx?.activeTemporaryInjuries) ? ctx.activeTemporaryInjuries : []).forEach((inj) => {
      if (!inj || typeof inj !== 'object') return;
      if (inj.attribution !== 'training_overload' && inj.attribution !== 'mixed') return;
      const region = inj.region || 'lower_back';
      const date = getInjuryDate(inj, todayIso);
      // Count from the logs so the limit and this week's total use the same lifts. The saved
      // snapshot is only for logs that are gone, and only if it was taken for this date.
      const windowStart = shiftIsoDate(date, -7);
      const hasLogs = (logs || []).some((l) => l && (l.date || '') >= windowStart && (l.date || '') <= date);
      let snap = inj.prior7dStrainSnapshot;
      if (!snap || hasLogs || (snap.capturedAt || inj.createdAt || date) !== date) {
        const sets = getRegionSets(logs, region, date);
        snap = { regionSets: sets.length, avgRpe: sets.length ? sets.reduce((s, l) => s + (Number(l.rpe) || 8.0), 0) / sets.length : 8.0 };
      }
      const sets = Number(snap.regionSets) || 0;
      const measured = sets >= MIN_MEASURED_SETS ? sets : null;
      const baseSets = Math.max(MIN_MEASURED_SETS, sets || 6);
      const rpe = Number(snap.avgRpe) || 8.0;
      // +1 set for every 3 injury-free weeks since the injury expired, up to 8
      const bonus = inj.expiresAt && inj.expiresAt < todayIso
        ? Math.min(8, Math.floor((new Date(todayIso) - new Date(inj.expiresAt)) / (21 * 86400000)))
        : 0;
      const b = out[region];
      if (!b) {
        out[region] = { region, baselineSets: baseSets, measuredSets: measured, progressionBonusSets: bonus, baselineRpe: Number(rpe.toFixed(1)), injuryCount: 1, lastIncidentDate: date };
        return;
      }
      b.injuryCount += 1;
      b.baselineSets = Math.min(b.baselineSets, baseSets);
      if (measured !== null) b.measuredSets = b.measuredSets === null ? measured : Math.min(b.measuredSets, measured);
      b.baselineRpe = Number(((b.baselineRpe + rpe) / 2).toFixed(1));
      if (date > b.lastIncidentDate) {
        b.lastIncidentDate = date;
        b.progressionBonusSets = bonus;
      }
    });
    Object.values(out).forEach((b) => {
      b.currentSetTolerance = b.baselineSets + b.progressionBonusSets;
      b.warnAtSets = b.measuredSets === null ? null : b.measuredSets + b.progressionBonusSets;
    });
    return out;
  }

  // Regions a cardio session still works. Used for wording on days without lifting.
  const CARDIO_REGIONS = {
    run: ['ankle', 'knee', 'hip'],
    row: ['lower_back', 'elbow_wrist']
  };
  const CARDIO_NAMES = { run: 'Running and walking use', row: 'Rowing uses', pilates_yoga: 'Pilates and yoga use' };

  // The healed region closest to (85%+) or past the weekly sets that preceded its injury.
  function findToleranceWarning({ ctx, logs = [], plannedLifts = [], todayIso = '', todayMode = 'lift' }) {
    if (!todayIso) return null;
    const baselines = { ...(ctx?.tissueToleranceBaselines || {}), ...computeToleranceBaselines({ ctx, logs, todayIso }) };
    const stillHurt = new Set((ctx?.activeTemporaryInjuries || [])
      .filter((i) => i && i.active !== false && (!i.expiresAt || i.expiresAt >= todayIso))
      .map((i) => i.region || 'lower_back'));
    const hits = Object.entries(baselines).map(([region, b]) => {
      const limit = Number(b?.warnAtSets !== undefined ? b.warnAtSets : b?.currentSetTolerance) || 0;
      return { region, limit, date: b?.lastIncidentDate, sets: limit ? getRegionSets(logs, region, todayIso).length : 0 };
    }).filter((h) => h.limit > 0 && !stillHurt.has(h.region) && h.sets >= h.limit * 0.85)
      .sort((a, b) => b.sets / b.limit - a.sets / a.limit);
    if (!hits.length) return null;
    const { region, limit, sets, date } = hits[0];
    const when = isIsoDate(date) ? ` on ${new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '';
    const label = region.replace('_', region === 'elbow_wrist' ? '/' : ' ');
    const adds = [...new Set(plannedLifts)].filter((n) => matchesToleranceRegion(n, region));
    let advice;
    if (todayMode === 'lift') {
      advice = adds.length ? `Today's circuit adds more: ${adds.join(', ')}. Swap one, or do fewer rounds.` : 'Keep extra work for this area light today.';
    } else if (todayMode === 'done') {
      advice = 'Keep extra work for this area light until your next workout.';
    } else if ((CARDIO_REGIONS[todayMode] || []).includes(region)) {
      advice = `There are no lifts today, but ${CARDIO_NAMES[todayMode].toLowerCase()} this area too, so keep the effort easy.`;
    } else {
      advice = 'There are no lifts today, so this area gets a break.';
    }
    return {
      shouldWarn: true,
      severity: 'moderate',
      kind: 'tolerance',
      headline: `⚠️ ${sets >= limit ? 'At' : 'Close to'} Your Past-Injury Workload (${label})`,
      detail: `${sets} ${label} sets in the last 7 days. Your limit is ${limit}, based on the week before your last ${label} injury${when}. ${advice}`
    };
  }

  // `todayMode` ('lift', 'run', 'row', 'pilates_yoga' or 'done') changes only the wording,
  // never whether a warning shows: the day type is itself chosen using this warning.
  function evaluateRedlineAlert(args) {
    const alert = evaluateBaseRedlineAlert(args);
    const tolerance = findToleranceWarning(args);
    if (!tolerance) return alert;
    return alert.shouldWarn ? { ...alert, detail: `${alert.detail} Also: ${tolerance.detail}` } : tolerance;
  }

  function evaluateBaseRedlineAlert({
    ctx,
    directives,
    compiledModel,
    recent7dSetsCount = 0,
    avgRpe7 = 8.0,
    recommendedCardioDurationMins = 30,
    todayCheckInText = '',
    todayIso = '',
    todayMode = 'lift'
  }) {
    const lifting = todayMode === 'lift';
    const trainerCap = directives?.targetRpeCap != null && Number(directives.targetRpeCap) < 8.0
      ? Number(directives.targetRpeCap)
      : null;
    const baselines = ctx?.tissueToleranceBaselines || {};
    const warnTokens = Array.isArray(directives?.earlyWarningKeywords) ? directives.earlyWarningKeywords : [];
    const todayLow = String(todayCheckInText || '').toLowerCase();
    const matchedEarlyWarn = warnTokens.filter((tok) => todayLow.includes(String(tok).toLowerCase()));

    if (trainerCap !== null && trainerCap <= 7.0) {
      return {
        shouldWarn: true,
        severity: 'high',
        headline: `🛑 Redline & Injury-Trajectory Guard Active (Capped at RPE ${trainerCap.toFixed(1)})`,
        detail: `${directives?.recoveryFocus ? `Protecting ${directives.recoveryFocus}. ` : ''}Your Pro Trainer flagged elevated strain—${lifting ? `all lifts today are capped at RPE ${trainerCap.toFixed(1)} with controlled 3s tempo, or switch to a ${recommendedCardioDurationMins}m recovery walk/row.` : `keep any training today at or below RPE ${trainerCap.toFixed(1)}.`}`
      };
    }

    const model = compiledModel || {};
    if (model.fatigue && model.fatigue.shouldAutoDeload) {
      return {
        shouldWarn: true,
        severity: 'high',
        headline: `🛑 Auto-Deload Active (Fatigue ${model.fatigue.score}/100 — ${lifting ? '2 Rounds & ' : ''}RPE 7.0 Cap)`,
        detail: `${model.fatigue.deloadReasonSummary ? `Triggered by ${model.fatigue.deloadReasonSummary}. ` : ''}${lifting ? 'Session volume is lightened to 2 rounds and effort capped at RPE 7.0 to restore readiness.' : 'Keep any training today at or below RPE 7.0. Lift days stay lighter until your fatigue drops.'}`
      };
    }

    if (recent7dSetsCount >= 6 && avgRpe7 >= 8.8) {
      return {
        shouldWarn: true,
        severity: 'high',
        headline: `🛑 High Redline Strain Alert (7-Day Avg RPE ${avgRpe7})`,
        detail: `You've been pushing near max effort across ${recent7dSetsCount} sets this week. Ease back to RPE 7.5 today so tendons and CNS recover before an overuse strain occurs.`
      };
    }

    if (model.acwr && model.acwr.status !== 'insufficient_history' && model.acwr.peakAcwr >= 1.5) {
      return {
        shouldWarn: true,
        severity: 'high',
        headline: `⚠️ Workload Spike Guard (ACWR ${model.acwr.peakAcwr}x — Above 1.5x Sweet Spot)`,
        detail: `Your 7-day load jumped well above your 6-week baseline (Strength ${model.acwr.strengthAcwr}x, Impact ${model.acwr.impactAcwr}x). Keep effort capped at RPE 7.5 today to prevent overuse strain.`
      };
    }

    if (model.fatigue && (model.fatigue.velocityDecayCount >= 2 || model.fatigue.rpeDriftCount >= 2)) {
      return {
        shouldWarn: true,
        severity: 'moderate',
        headline: '⚠️ Neuromuscular Fatigue Detected (Rep Speed Slowing / RPE Drift)',
        detail: `Rep speed or effort at matched weights has drifted across ${Math.max(model.fatigue.velocityDecayCount, model.fatigue.rpeDriftCount)} lifts—${lifting ? 'prioritizing fresh muscle groups and controlled tempo today.' : 'time away from lifting today helps you recover.'}`
      };
    }

    if (matchedEarlyWarn.length > 0) {
      return {
        shouldWarn: true,
        severity: 'moderate',
        headline: `⚠️ Early Warning Signal Detected ("${matchedEarlyWarn.join(', ')}")`,
        detail: `Similar check-in cues preceded a past setback—${lifting ? "today's circuit has been adjusted to protect joint load." : 'keep any training today easy, and stop if it gets worse.'}`
      };
    }

    const activeInj = (ctx?.activeTemporaryInjuries || []).filter((i) => !i.expiresAt || i.expiresAt >= todayIso);
    if (activeInj.length > 0 && Object.keys(baselines).length > 0) {
      return {
        shouldWarn: true,
        severity: 'moderate',
        headline: `⚠️ Active Injury Guard (${activeInj[0].name})`,
        detail: `Protecting ${String(activeInj[0].region || 'affected area').replace('_', ' ')} while tracking your adaptive tolerance baseline.`
      };
    }

    return { shouldWarn: false, severity: 'none', headline: '', detail: '' };
  }

  // Changes whenever a workout is added or removed, or an injury is logged. Views use it
  // to tell whether a saved review is still current. Aging out of a window never changes it.
  function trainingEventKey({ ctx, logs = [], cardio = [], activities = [] }) {
    const injuries = (ctx?.activeTemporaryInjuries || []).map((i) => (typeof i === 'string' ? i : i?.id || i?.name || '')).sort().join(',');
    return [logs.length, cardio.length, activities.length, injuries].join('|');
  }

  // Lifting days plus cardio sessions. A lifting day has ~20 logged sets, so never count rows.
  function countWorkouts(logs = [], cardio = []) {
    return new Set((logs || []).map((l) => l?.date).filter(Boolean)).size + (cardio || []).length;
  }

  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  }

  function isRunOrRow(c) {
    const m = String(c?.modality || '').toLowerCase();
    return /row/.test(m) ? 'row' : (/run/.test(m) ? 'run' : '');
  }

  // Estimated one-rep max (Epley). Reps past 20 add nothing: the formula stops meaning anything.
  function estimatedMax(l) {
    return (Number(l.weight) || 0) * (1 + Math.min(20, Number(l.reps) || 0) / 30);
  }

  function didPlannedSet(l) {
    const w = l.prescribedWeight;
    const r = l.prescribedReps;
    return w != null && Number(l.weight) >= Number(w) && (r == null || Number(l.reps) >= Number(r)) && (Number(l.rpe) || 8) <= 8.5;
  }

  // Best set of each lift in an early and a late window. Weighted lifts compare estimated
  // strength; bodyweight and band lifts compare reps, bands only at the same band.
  function compareLifts(early, late) {
    const best = (sets) => {
      const by = {};
      sets.forEach((l) => {
        const weighted = Number(l.weight) > 0;
        const band = l.bandLevel || l.band_level || '';
        const key = `${liftIdentity(l.exercise)}|${weighted ? 'w' : 'r'}|${weighted ? '' : band}`;
        const score = weighted ? estimatedMax(l) : (Number(l.reps) || 0);
        if (score > 0 && (!by[key] || score > by[key].score)) by[key] = { score, weighted, name: resolveCanonicalLiftName(l.exercise), weight: Number(l.weight) || 0, reps: Number(l.reps) || 0, asPlanned: didPlannedSet(l) };
      });
      return by;
    };
    const a = best(early);
    const b = best(late);
    const say = (x) => (x.weighted ? `${x.weight} lb × ${x.reps}` : `${x.reps} reps`);
    return Object.keys(b).filter((k) => a[k]).map((k) => ({
      name: b[k].name,
      then: say(a[k]),
      now: say(b[k]),
      pct: Math.round((b[k].score / a[k].score - 1) * 100),
      // Doing a lighter plan in full is not evidence of lost strength
      lighterPlan: b[k].score < a[k].score && b[k].asPlanned
    })).sort((x, y) => x.lighterPlan - y.lighterPlan || y.pct - x.pct || x.name.localeCompare(y.name));
  }

  const PROGRESS_MIN_DAYS = 56;
  const BIG_PICTURE_MIN_DAYS = 21;

  function windowRows({ logs, cardio, todayIso, days }) {
    const from = days ? shiftIsoDate(todayIso, -days + 1) : '';
    const inside = (x) => x && x.date && x.date >= from && x.date <= todayIso;
    const l = (logs || []).filter(inside);
    const c = (cardio || []).filter(inside);
    const first = [...l, ...c].map((x) => x.date).sort()[0] || '';
    return { l, c, first, span: first ? daysBetween(first, todayIso) + 1 : 0 };
  }

  function between(rows, from, to) {
    return rows.filter((x) => x.date >= from && x.date <= to);
  }

  function summarizeBigPicture({ logs = [], cardio = [], todayIso, categoryOf = () => '' }) {
    const { l, c, first, span } = windowRows({ logs, cardio, todayIso, days: 90 });
    if (span < BIG_PICTURE_MIN_DAYS) {
      return { ready: false, daysLogged: span, readyOn: first ? shiftIsoDate(first, BIG_PICTURE_MIN_DAYS - 1) : '' };
    }
    const third = Math.floor(span / 3);
    const lifts = compareLifts(between(l, first, shiftIsoDate(first, third - 1)), between(l, shiftIsoDate(todayIso, -third + 1), todayIso));
    const split = { upper: 0, lower: 0, core: 0 };
    l.forEach((x) => {
      const cat = String(categoryOf(x.exercise) || '');
      if (/upper|shoulder|arm/i.test(cat)) split.upper += 1;
      else if (/lower|cal(?:f|ves)|hip/i.test(cat)) split.lower += 1;
      else if (/core/i.test(cat)) split.core += 1;
    });
    const weeks = span / 7;
    return {
      ready: true,
      from: first,
      weeks: Math.round(weeks),
      liftDaysPerWeek: Number((new Set(l.map((x) => x.date)).size / weeks).toFixed(1)),
      cardioPerWeek: Number((c.length / weeks).toFixed(1)),
      split,
      avgRpe: l.length ? Number((l.reduce((s, x) => s + (Number(x.rpe) || 8), 0) / l.length).toFixed(1)) : null,
      lifts,
      up: lifts.filter((x) => x.pct >= 3).length,
      flat: lifts.filter((x) => !x.lighterPlan && x.pct > -3 && x.pct < 3).length,
      down: lifts.filter((x) => !x.lighterPlan && x.pct <= -3).length,
      lighterPlan: lifts.filter((x) => x.lighterPlan).length
    };
  }

  // Then-versus-now over a long range. No AI: every number comes straight from the logs.
  function summarizeProgress({ logs = [], cardio = [], todayIso, days = 0 }) {
    const { l, c, first, span } = windowRows({ logs, cardio, todayIso, days });
    const dates = [...new Set(l.map((x) => x.date))].sort();
    const totals = {
      liftDays: dates.length,
      sets: l.length,
      pounds: l.reduce((s, x) => s + (Number(x.weight) || 0) * (Number(x.reps) || 0), 0),
      cardioSessions: c.length,
      miles: Number(c.filter((x) => /run|walk/i.test(x.modality || '')).reduce((s, x) => s + (Number(x.distance) || 0), 0).toFixed(1))
    };
    const out = { ready: span >= PROGRESS_MIN_DAYS, from: first, daysLogged: span, totals };
    if (!out.ready) {
      out.readyOn = first ? shiftIsoDate(first, PROGRESS_MIN_DAYS - 1) : '';
      return out;
    }
    const w = Math.min(42, Math.floor(span / 3));
    const thenTo = shiftIsoDate(first, w - 1);
    const nowFrom = shiftIsoDate(todayIso, -w + 1);
    const perWeek = (rows) => Number((new Set(rows.map((x) => x.date)).size / (w / 7)).toFixed(1));
    const speed = (rows, kind) => {
      const ok = rows.filter((x) => isRunOrRow(x) === kind && Number(x.duration) > 0 && Number(kind === 'row' ? x.meters : x.distance) > 0);
      if (ok.length < 2) return null;
      const mins = ok.reduce((s, x) => s + Number(x.duration), 0);
      return kind === 'row'
        ? Math.round(ok.reduce((s, x) => s + Number(x.meters), 0) / mins)
        : mins / ok.reduce((s, x) => s + Number(x.distance), 0);
    };
    const mmss = (v) => { const s = Math.round(v * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const lT = between(l, first, thenTo), lN = between(l, nowFrom, todayIso), cT = between(c, first, thenTo), cN = between(c, nowFrom, todayIso);
    const rT = speed(cT, 'run'), rN = speed(cN, 'run'), oT = speed(cT, 'row'), oN = speed(cN, 'row');
    return {
      ...out,
      windowWeeks: Math.round(w / 7),
      thenTo,
      nowFrom,
      lifts: compareLifts(lT, lN),
      liftDaysPerWeek: { then: perWeek(lT), now: perWeek(lN) },
      runPace: rT && rN ? { then: mmss(rT), now: mmss(rN), better: rN < rT } : null,
      rowSpeed: oT && oN ? { then: oT, now: oN, better: oN > oT } : null
    };
  }

  global.BasementEngine = {
    trainingEventKey,
    countWorkouts,
    summarizeBigPicture,
    summarizeProgress,
    LIFT_NAME_ALIASES,
    resolveCanonicalLiftName,
    liftIdentity,
    isSpineLoadingLift,
    detectBackFlag,
    resolveBackProtection,
    isShoulderRiskLift,
    resolveShoulderProtection,
    resolveJointProtection,
    getJointRisk,
    getActiveQueue,
    getActiveAvoidLifts,
    getBlockedLiftReason,
    getLiftWeightCap,
    findExerciseModel,
    applyCircuitSafety,
    compareLogOrder,
    placeQueuedLifts,
    APP_VERSION,
    describeLoadBasis,
    getDecisionTags,
    computeAthleteBiometricsFromCtx,
    getSmallLiftStartWeight,
    computeColdStartPrescription,
    normalizeMesocyclePhase,
    parseTrainerDirectives,
    getZoneSorenessLevel,
    buildSessionEffortGameplan,
    getStationEffortProfile,
    buildCardioPrescription,
    evaluateRedlineAlert,
    matchesToleranceRegion,
    getInjuryDate,
    parseInjuryDate,
    shiftIsoDate,
    computeToleranceBaselines
  };
})(window);
