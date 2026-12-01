// Basement Lab · Shared Exercise Home-Gym Catalog, Muscle Taxonomy & Live Photo Auto-Resolver
(function (global) {
  'use strict';

  const PHOTO_CDN = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
  const FULL_DB_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';

  const MUSCLE_TAXONOMY_LABELS = {
    quads: 'Quadriceps',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    lats: 'Lats',
    upper_back: 'Upper Back & Traps',
    chest: 'Chest',
    front_delts: 'Front Delts',
    side_delts: 'Side Delts',
    rear_delts: 'Rear Delts & Cuff',
    calves: 'Calves & Soleus',
    tibialis: 'Anterior Tibialis',
    adductors: 'Adductors',
    abductors: 'Hip Abductors',
    core: 'Core & Obliques'
  };

  const BASE_EXERCISES = [
    {
      name: 'Goblet Squat', slug: 'Goblet_Squat', category: 'Lower', equipment: 'Dumbbell', weight: 50, reps: 10,
      primaryMovers: ['quads', 'glutes'], secondaryMovers: ['core', 'adductors'],
      muscles: 'Quadriceps, Glutes & Core',
      topCue: 'Cup vertical dumbbell snug against sternum; feet shoulder-width, toes turned out 15°.',
      bottomCue: 'Sit hips straight down between heels with chest tall and elbows brushing inside knees.',
      quickCue: 'Remember to keep the DB glued against your breastbone, sit your hips straight down between your heels (don’t fold forward like a lawnchair), and push your knees out over your toes.',
      cue: '1. Cup the top head of a vertical dumbbell tightly against your breastbone with both palms.\n2. Stand shoulder-width apart with toes flared 15–20 degrees.\n3. Sit your hips straight down between your heels while letting your elbows brush inside your knees.\n4. Drive through your whole foot to stand tall.',
      trap: '• The "Folding Lawnchair" Trap: Letting the dumbbell drift away from your chest so your upper back rounds forward.',
      science: 'Anterior load counterbalances your center of mass, maximizing quad flexion with minimal lumbar shear.'
    },
    {
      name: 'Dumbbell Sumo Squat', slug: 'Plie_Dumbbell_Squat', category: 'Lower', equipment: 'Dumbbell', weight: 45, reps: 12,
      primaryMovers: ['adductors', 'glutes', 'quads'], secondaryMovers: ['hamstrings', 'core'],
      muscles: 'Adductors, Glutes & Quads',
      topCue: 'Wide stance with toes flared 45°; hold DB vertically at center.',
      bottomCue: 'Drop hips straight down like an elevator while driving knees wide over pinky toes.',
      quickCue: 'Remember to push your knees wide in line with your 45° flared toes and lower your torso straight down like an elevator.',
      cue: '1. Step out to 1.5x shoulder width and flare your toes out 45 degrees.\n2. Hold one heavy dumbbell vertically.\n3. Lower your hips straight down while actively pushing knees outward.\n4. Squeeze inner thighs and glutes at the top.',
      trap: '• The "Valgus Knee Cave" Trap: Letting your knees collapse inward as you push out of the bottom.',
      science: 'Wide hip abduction shifts mechanical tension onto the adductor magnus and glute medius.'
    },
    {
      name: 'Dumbbell Bulgarian Split Squat', slug: 'Split_Squat_with_Dumbbells', category: 'Lower', equipment: 'Dumbbell', weight: 25, reps: 10,
      primaryMovers: ['quads', 'glutes'], secondaryMovers: ['hamstrings', 'abductors', 'core'],
      muscles: 'Unilateral Quads & Glutes',
      topCue: 'Rest laces of rear foot on bench; keep feet hip-width apart like train tracks.',
      bottomCue: 'Lower rear knee toward mat with a slight 10° forward torso lean.',
      quickCue: 'Remember to keep feet hip-width apart like train tracks (not a tightrope) and put 85% of your weight on your front foot.',
      cue: '1. Stand 2 feet ahead of your bench and rest laces of back foot on pad.\n2. Lower over 3 seconds until back knee hovers 1 inch above floor.\n3. Drive hard through front midfoot to stand back up.',
      trap: '• The "Tightrope Wobble" Trap: Lining front foot directly in front of rear foot.',
      science: 'Places full unilateral overload on a single leg within the 50-lb dumbbell ceiling.'
    },
    {
      name: 'Dumbbell Romanian Deadlift', slug: 'Stiff-Legged_Dumbbell_Deadlift', category: 'Lower', equipment: 'Dumbbell', weight: 45, reps: 10,
      primaryMovers: ['hamstrings', 'glutes'], secondaryMovers: ['upper_back', 'core'],
      muscles: 'Hamstrings, Glutes & Erectors',
      topCue: 'Stand hip-width with soft 15° knee bend; hold dumbbells against front of thighs.',
      bottomCue: 'Push hips straight back like shutting a car door until dumbbells reach mid-shin.',
      quickCue: 'Remember to push your butt straight back like shutting a car door and stop at mid-shin before your lower back rounds.',
      cue: '1. Stand hip-width apart with soft 15-degree knee bend.\n2. Push hips straight back like closing a car door.\n3. Shave dumbbells down thighs/shins to mid-shin, pause 2s, and drive hips forward.',
      trap: '• The "Fishing Rod Spine" Trap: Rounding your lower back after hips stop moving backward.',
      science: 'Pure hip hinge loads hamstrings in their lengthened position.'
    },
    {
      name: 'Bodyweight Glute Bridge', slug: 'Butt_Lift_Bridge', category: 'Lower', equipment: 'Bodyweight', weight: 0, reps: 15,
      primaryMovers: ['glutes'], secondaryMovers: ['hamstrings', 'core'],
      muscles: 'Glutes & Pelvic Stability',
      topCue: 'Lie flat on floor with knees bent and heels 6 inches from glutes.',
      bottomCue: 'Tuck tailbone under and press hips into a straight diagonal line.',
      quickCue: 'Remember to flatten your lower back into the mat first, drive through your heels, and hold a 2-second glute squeeze at the top.',
      cue: '1. Lie on back with heels 6 inches from glutes.\n2. Tuck tailbone under and drive through heels to lift hips.\n3. Hold 2 seconds at the top.',
      trap: '• The "Belly Flare" Trap: Pushing stomach toward ceiling by arching lumbar spine.',
      science: 'High glute max activation with zero axial spine compression.'
    },
    {
      name: 'Flat Dumbbell Bench Press', slug: 'Dumbbell_Bench_Press', category: 'Upper Push', equipment: 'Dumbbell', weight: 45, reps: 10,
      primaryMovers: ['chest'], secondaryMovers: ['front_delts'],
      muscles: 'Pectoralis Major, Anterior Delts & Triceps',
      topCue: 'Lie flat on bench with shoulder blades pinched into pad; dumbbells stacked over shoulders.',
      bottomCue: 'Lower dumbbells to chest level with a 45° arrow elbow tuck.',
      quickCue: 'Remember to pinch your shoulder blades into your back pockets and tuck your elbows at a 45° arrow angle.',
      cue: '1. Lie flat on bench and retract shoulder blades.\n2. Angle elbows 45 degrees from ribs.\n3. Lower dumbbells over 3s to chest level and press smoothly.',
      trap: '• The "Letter T" Flare Trap: Flaring elbows out 90 degrees in line with shoulders.',
      science: 'A 45-degree scapular-plane elbow tuck clears the subacromial space.'
    },
    {
      name: 'Incline Dumbbell Bench Press', slug: 'Incline_Dumbbell_Press', category: 'Upper Push', equipment: 'Dumbbell', weight: 40, reps: 10,
      primaryMovers: ['chest', 'front_delts'], secondaryMovers: ['side_delts'],
      muscles: 'Clavicular Upper Chest & Front Delts',
      topCue: 'Set bench to shallow 30° incline; plant feet flat and pin upper back against pad.',
      bottomCue: 'Lower dumbbells to upper chest with 45° elbow tuck.',
      quickCue: 'Remember to use a shallow 30° bench angle, tuck your elbows 45° into an arrow shape, and keep your lower back anchored.',
      cue: '1. Set bench to 30-degree incline.\n2. Lower dumbbells over 3s with 45-degree elbow tuck.\n3. Press straight up toward ceiling.',
      trap: '• The "Belly Bridge" Trap: Arching lower back high off incline pad.',
      science: '30-degree incline aligns resistance with clavicular upper chest fibers.'
    },
    {
      name: 'Single-Arm Dumbbell Row', slug: 'One-Arm_Dumbbell_Row', category: 'Upper Pull', equipment: 'Dumbbell', weight: 50, reps: 10,
      primaryMovers: ['lats', 'upper_back'], secondaryMovers: ['rear_delts', 'core'],
      muscles: 'Lats, Rhomboids & Mid-Back',
      topCue: 'Brace non-working hand on bench with a flat table-top back.',
      bottomCue: 'Sweep elbow back in an arc toward your rear hip pocket; pause 1s.',
      quickCue: 'Remember to keep your back flat like a table and saw your elbow back in an arc toward your rear hip pocket.',
      cue: '1. Brace hand on bench with flat back.\n2. Pull elbow back in an arc toward rear hip pocket.\n3. Pause 1s at top, lower over 3s.',
      trap: '• The "Lawnmower Torso Twist" Trap: Rotating chest sideways and yanking dumbbell to neck.',
      science: 'Arcing elbow toward hip aligns with lower latissimus fibers.'
    },
    {
      name: 'Chest-Supported Incline Row', slug: 'Dumbbell_Incline_Row', category: 'Upper Pull', equipment: 'Dumbbell', weight: 35, reps: 12,
      primaryMovers: ['upper_back', 'lats'], secondaryMovers: ['rear_delts'],
      muscles: 'Upper Back, Rhomboids & Rear Delts',
      topCue: 'Lie chest-down on a 30° incline bench with arms hanging straight down.',
      bottomCue: 'Drive elbows past ribs and squeeze shoulder blades together for 1s.',
      quickCue: 'Remember to keep your breastbone glued to the bench pad the entire rep and drive your elbows past your ribs.',
      cue: '1. Lie chest-down on 30-degree incline bench.\n2. Drive elbows past ribs and squeeze shoulder blades 1s.\n3. Lower over 3s without lifting chest.',
      trap: '• The "Dolphin Heave" Trap: Lifting chest off bench pad at top of rep.',
      science: 'Eliminates 100% of lumbar shear and lower-back erector fatigue.'
    },
    {
      name: 'Dumbbell Pullover', slug: 'Bent-Arm_Dumbbell_Pullover', category: 'Upper Pull', equipment: 'Dumbbell', weight: 40, reps: 12,
      primaryMovers: ['lats'], secondaryMovers: ['chest', 'core'],
      muscles: 'Lats, Serratus & Ribcage Expansion',
      topCue: 'Lie flat on bench holding one dumbbell diamond-style over chest.',
      bottomCue: 'Exhale to keep lower ribs down while arcing dumbbell overhead.',
      quickCue: 'Remember to exhale and press your lower ribs flat into the bench as the DB arcs overhead.',
      cue: '1. Lie flat on bench cupping top plate of dumbbell.\n2. Exhale to anchor ribs and arc dumbbell behind head over 3s.\n3. Pull back over chest using lats.',
      trap: '• The "Rib Flare Arch" Trap: Popping lower back and ribcage high off bench.',
      science: 'Loads lats in fully lengthened overhead position.'
    },
    {
      name: 'Dumbbell Lateral Raise', slug: 'Side_Lateral_Raise', category: 'Shoulders', equipment: 'Dumbbell', weight: 15, reps: 15,
      primaryMovers: ['side_delts'], secondaryMovers: ['front_delts', 'upper_back'],
      muscles: 'Medial Deltoids',
      topCue: 'Stand tall with dumbbells slightly in front of thighs angled 30° forward.',
      bottomCue: 'Push hands outward toward side walls to shoulder height.',
      quickCue: 'Remember to angle your arms 30° slightly forward and push your hands OUT toward the side walls without shrugging.',
      cue: '1. Stand tall with shoulders relaxed down.\n2. Angle arms 20–30 degrees forward.\n3. Raise to shoulder height, pause 1s, lower over 3s.',
      trap: '• The "Ear Shrug" Trap: Shrugging shoulders toward ears.',
      science: '30-degree scapular plane isolates lateral deltoid safely.'
    },
    {
      name: 'Seated Calf Raise', slug: 'Dumbbell_Seated_One-Leg_Calf_Raise', category: 'Calves & Hips', equipment: 'Dumbbell', weight: 45, reps: 15,
      primaryMovers: ['calves'], secondaryMovers: ['tibialis'],
      muscles: 'Soleus & Achilles Tendon',
      topCue: 'Sit tall on bench with knees bent 90°, balls of feet on block, DBs on knees.',
      bottomCue: 'Lower heels into a 2-second dead-stop stretch, then drive high onto big toes.',
      quickCue: 'Remember to hold a strict 2-second dead-stop pause at the bottom stretch before driving onto your big-toe knuckle.',
      cue: '1. Sit on bench with balls of feet on block and DBs on knees.\n2. Lower heels into deep 2s pause stretch.\n3. Drive onto big-toe knuckle.',
      trap: '• The "Pogo-Stick Bounce" Trap: Bouncing out of the bottom stretch.',
      science: 'Bent knee isolates the deep soleus muscle.'
    },
    {
      name: 'Banded Clamshell', slug: 'Side_Leg_Raises', category: 'Calves & Hips', equipment: 'Band', weight: 0, reps: 15,
      primaryMovers: ['abductors'], secondaryMovers: ['glutes'],
      muscles: 'Glute Medius & Knee/Shin Alignment',
      topCue: 'Lie on side with loop band above knees and hips stacked vertically.',
      bottomCue: 'Keep heels glued together and open top knee upward without rolling pelvis back.',
      quickCue: 'Remember to keep your heels glued together and open your top knee using only your side-glute without rolling your pelvis backward.',
      cue: '1. Loop band above knees on side.\n2. Keep heels together and lift top knee upward.\n3. Hold 2s at top.',
      trap: '• The "Pelvic Roll-Back" Trap: Rolling torso backward to fake knee opening.',
      science: 'Strengthens glute medius external rotation.'
    },
    {
      name: 'Side-Lying Hip Abduction', slug: 'Side_Leg_Raises', category: 'Calves & Hips', equipment: 'Bodyweight', weight: 0, reps: 15,
      primaryMovers: ['abductors'], secondaryMovers: ['glutes', 'core'],
      muscles: 'Glute Medius',
      topCue: 'Lie on side with top leg straight, angled 5–10° behind body line.',
      bottomCue: 'Lift top heel 35° toward ceiling without rolling pelvis backward.',
      quickCue: 'Remember to keep your top leg 5° behind your torso and lead upward with your heel.',
      cue: '1. Lie on side with top leg straight behind torso.\n2. Lead with heel and lift 35 degrees.\n3. Hold 2s at top.',
      trap: '• The "Front-Pocket Kick" Trap: Drifting leg forward with toes up.',
      science: 'Isolates posterior gluteus medius fibers.'
    },
    {
      name: 'Copenhagen Side-Plank Hip Adduction', slug: 'Side_Bridge', category: 'Calves & Hips', equipment: 'Bodyweight', weight: 0, reps: 10,
      primaryMovers: ['adductors'], secondaryMovers: ['core'],
      muscles: 'Inner-Thigh Adductors & Obliques',
      topCue: 'Side-plank on forearm with top inner knee resting on bench pad.',
      bottomCue: 'Press down through top knee on bench to lift hips into a straight line.',
      quickCue: 'Remember to rest your inner knee on the bench pad and drive down through your top knee to lift your hips straight up without twisting.',
      cue: '1. Prop on bottom forearm facing bench and rest top inner knee on bench pad.\n2. Press top knee down into bench to lift hips into straight line.\n3. Hold 2s at top.',
      trap: '• The "Twisted Hip" Trap: Letting top shoulder and hip sag forward.',
      science: 'Balances lateral hip strength with medial adductor stability to protect the groin and medial knee.'
    },
    {
      name: 'Wall Tibialis Raise', slug: 'Standing_Toe_Touches', category: 'Calves & Hips', equipment: 'Bodyweight', weight: 0, reps: 20,
      primaryMovers: ['tibialis'], secondaryMovers: ['calves'],
      muscles: 'Tibialis Anterior',
      topCue: 'Lean butt and shoulders flat against wall with heels 14–18 inches out in front.',
      bottomCue: 'Pull toes as high up toward shins as possible for a 2s hold.',
      quickCue: 'Remember to keep your knees locked straight and pull your toes as high up toward your shins as possible.',
      cue: '1. Lean back against wall with heels 14–18 inches forward.\n2. Pull toes high toward shins.\n3. Hold 2s at top.',
      trap: '• The "Knee-Bend Cheat" Trap: Bending knees instead of dorsiflexing ankles.',
      science: 'Strengthens anterior tibialis tendon.'
    },
    {
      name: 'Side Plank', slug: 'Side_Bridge', category: 'Core', equipment: 'Bodyweight', weight: 0, reps: 30,
      primaryMovers: ['core'], secondaryMovers: ['abductors', 'glutes'],
      muscles: 'Obliques & Glute Medius',
      topCue: 'Prop on bottom forearm with elbow directly under shoulder.',
      bottomCue: 'Lift hips high into a straight diagonal plank.',
      quickCue: 'Remember to push the floor away through your bottom forearm and keep your top hip stacked vertically.',
      cue: '1. Lie on side with elbow under shoulder.\n2. Lift hips into straight line.\n3. Hold steady.',
      trap: '• The "Chest-Roll Collapse" Trap: Letting top shoulder roll forward.',
      science: 'Strengthens QL, obliques, and glute medius.'
    },
    {
      name: 'Dumbbell External Rotation', slug: 'External_Rotation', category: 'Shoulders', equipment: 'Dumbbell', weight: 10, reps: 15,
      primaryMovers: ['rear_delts'], secondaryMovers: ['upper_back'],
      muscles: 'Infraspinatus & Rotator Cuff',
      topCue: 'Lie on side with top elbow bent 90° and pinned tightly against ribs.',
      bottomCue: 'Rotate forearm upward in an arc toward ceiling.',
      quickCue: 'Remember to keep your top elbow pinned tightly against your ribs like a door hinge.',
      cue: '1. Lie on side holding light DB.\n2. Pin elbow to ribs and rotate forearm upward.\n3. Lower over 3s.',
      trap: '• The "Elbow Lift-Off" Trap: Lifting elbow off ribs.',
      science: 'Isolates infraspinatus and teres minor across gravity.'
    },
    {
      name: 'Suitcase Carry (Single-Arm)', slug: 'Farmers_Walk', category: 'Core', equipment: 'Dumbbell', weight: 45, reps: 30,
      primaryMovers: ['core'], secondaryMovers: ['upper_back', 'abductors'],
      muscles: 'Quadratus Lumborum, Obliques & Grip',
      topCue: 'Hold a single dumbbell in one hand like a heavy suitcase.',
      bottomCue: 'Walk 12 slow steps per side as if balancing a glass of water on your head.',
      quickCue: 'Remember to walk slow and tall without leaning sideways like a teapot.',
      cue: '1. Hold single DB in one hand.\n2. Level shoulders and walk 12 slow steps per side.',
      trap: '• The "Teapot Lean" Trap: Tilting torso sideways.',
      science: 'Forces contralateral QL and glute medius anti-lateral-flexion bracing.'
    },
    {
      name: 'Dead Bug', slug: 'Dead_Bug', category: 'Core', equipment: 'Bodyweight', weight: 0, reps: 12,
      primaryMovers: ['core'], secondaryMovers: [],
      muscles: 'Deep Transverse Abdominis & Lumbar Brace',
      topCue: 'Lie on back with knees at 90° tabletop and lower back crushed flat into mat.',
      bottomCue: 'Extend opposite arm and heel toward floor while keeping lower back glued flat.',
      quickCue: 'Remember to exhale hard and crush your lower back flat into the mat the entire set.',
      cue: '1. Lie on back with knees at 90-degree tabletop.\n2. Press lower back flat into mat.\n3. Reach opposite arm and heel slowly, return and switch.',
      trap: '• The "Lumbar Tunnel" Trap: Letting lower back arch off mat.',
      science: 'Builds deep transverse abdominis stiffness with zero spinal flexion.'
    },
    {
      name: 'Half-Kneeling Hip Flexor Stretch', slug: 'Kneeling_Hip_Flexor', category: 'Mobility', equipment: 'Bodyweight', weight: 0, reps: 30,
      primaryMovers: [], secondaryMovers: ['glutes'],
      muscles: 'Psoas & Rectus Femoris',
      topCue: 'Kneel on one knee on pad with front foot planted at 90°.',
      bottomCue: 'Tuck tailbone under and glide hips forward 2 inches.',
      quickCue: 'Remember to squeeze your rear-leg glute FIRST and tuck your tailbone under.',
      cue: '1. Half-kneel on mat.\n2. Squeeze rear glute and glide hips forward 2 inches.',
      trap: '• The "Lower-Back Arch" Trap: Overarching lumbar spine.',
      science: 'Reciprocal inhibition releases tight iliopsoas.'
    },
    {
      name: 'Cat-Cow Thoracic Flow', slug: 'Cat_Stretch', category: 'Mobility', equipment: 'Bodyweight', weight: 0, reps: 10,
      primaryMovers: [], secondaryMovers: ['core', 'upper_back'],
      muscles: 'Thoracic & Lumbar Mobility',
      topCue: 'Set up in all-fours tabletop with hands under shoulders.',
      bottomCue: 'Alternate rounding mid-back toward ceiling and gliding breastbone forward.',
      quickCue: 'Remember to move segment-by-segment through your mid-back with slow breathing.',
      cue: '1. Start on hands and knees.\n2. Exhale and round upper/mid-back; inhale and glide chest forward.',
      trap: '• The "Lower-Back Hinge" Trap: Dishing only lower back.',
      science: 'Lubricates intervertebral discs and thoracic mobility.'
    }
  ];

  let fullDbPromise = null;
  let fullDbCache = null;

  function fetchFullDb() {
    if (fullDbCache) return Promise.resolve(fullDbCache);
    if (!fullDbPromise) {
      fullDbPromise = fetch(FULL_DB_URL)
        .then((r) => (r.ok ? r.json() : []))
        .then((list) => {
          fullDbCache = Array.isArray(list) ? list : [];
          return fullDbCache;
        })
        .catch(() => []);
    }
    return fullDbPromise;
  }

  function normalizeText(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function findBestDbMatch(name, preferredEquipment) {
    if (!fullDbCache || !fullDbCache.length) return null;
    const target = normalizeText(name);
    const words = target.split(' ').filter((w) => w.length > 2);
    let best = null;
    let bestScore = -1;
    for (const item of fullDbCache) {
      const itemName = normalizeText(item.name);
      if (itemName === target) return item;
      let score = 0;
      for (const w of words) {
        if (itemName.includes(w)) score += 3;
      }
      if (preferredEquipment && item.equipment && normalizeText(item.equipment).includes(normalizeText(preferredEquipment))) {
        score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
    return bestScore >= 3 ? best : null;
  }

  function inferMoversFromText(name, category = '') {
    const low = `${name} ${category}`.toLowerCase();
    if (/squat|lunge|step-up|wall sit/.test(low)) return { primaryMovers: ['quads', 'glutes'], secondaryMovers: ['hamstrings', 'core'] };
    if (/rdl|deadlift|hinge|good morning/.test(low)) return { primaryMovers: ['hamstrings', 'glutes'], secondaryMovers: ['upper_back', 'core'] };
    if (/bridge|thrust|donkey/.test(low)) return { primaryMovers: ['glutes'], secondaryMovers: ['hamstrings', 'core'] };
    if (/bench|floor press|push-up|fly|chest/.test(low)) return { primaryMovers: ['chest'], secondaryMovers: ['front_delts'] };
    if (/pullover|pulldown|lat/.test(low)) return { primaryMovers: ['lats'], secondaryMovers: ['upper_back', 'core'] };
    if (/row|shrug|pull-apart/.test(low)) return { primaryMovers: ['upper_back', 'lats'], secondaryMovers: ['rear_delts'] };
    if (/lateral raise|scaption/.test(low)) return { primaryMovers: ['side_delts'], secondaryMovers: ['front_delts'] };
    if (/rear delt|face pull|external rotation/.test(low)) return { primaryMovers: ['rear_delts'], secondaryMovers: ['upper_back'] };
    if (/overhead|shoulder press|arnold|front raise/.test(low)) return { primaryMovers: ['front_delts', 'side_delts'], secondaryMovers: ['core'] };
    if (/calf/.test(low)) return { primaryMovers: ['calves'], secondaryMovers: ['tibialis'] };
    if (/tibialis|toe raise/.test(low)) return { primaryMovers: ['tibialis'], secondaryMovers: ['calves'] };
    if (/clam|abduction|lateral walk|monster/.test(low)) return { primaryMovers: ['abductors'], secondaryMovers: ['glutes'] };
    if (/copenhagen|adduction|sumo/.test(low)) return { primaryMovers: ['adductors'], secondaryMovers: ['glutes', 'core'] };
    return { primaryMovers: ['core'], secondaryMovers: [] };
  }

  function mergeIntoLiftDb(existingMap) {
    const out = { ...(existingMap || {}) };
    for (const ex of BASE_EXERCISES) {
      if (!out[ex.name]) out[ex.name] = { ...ex };
    }
    return out;
  }

  function mergeIntoCatalogArray(existingArr) {
    const out = Array.isArray(existingArr) ? [...existingArr] : [];
    const seen = new Set(out.map((e) => e.name.toLowerCase()));
    for (const ex of BASE_EXERCISES) {
      if (!seen.has(ex.name.toLowerCase())) {
        out.push({ ...ex });
        seen.add(ex.name.toLowerCase());
      }
    }
    return out;
  }

  async function resolveExerciseAsync(name, preferredEquipment) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const seeded = BASE_EXERCISES.find((e) => e.name.toLowerCase() === clean.toLowerCase());
    if (seeded) return seeded;
    await fetchFullDb();
    const match = findBestDbMatch(clean, preferredEquipment);
    const slug = match?.id || 'Goblet_Squat';
    const eqRaw = (match?.equipment || preferredEquipment || 'Dumbbell').toLowerCase();
    const eq = eqRaw.includes('band') ? 'Band' : eqRaw.includes('body') ? 'Bodyweight' : 'Dumbbell';
    const inferred = inferMoversFromText(clean, match?.category || '');
    return {
      name: clean,
      slug,
      category: 'Core',
      equipment: eq,
      weight: eq === 'Dumbbell' ? 25 : 0,
      reps: 12,
      primaryMovers: inferred.primaryMovers,
      secondaryMovers: inferred.secondaryMovers,
      muscles: 'Full-Body Stabilizers',
      topCue: `Setup for ${clean}.`,
      bottomCue: `Peak contraction on ${clean}.`,
      quickCue: `Control tempo and keep joints aligned on ${clean}.`,
      cue: `1. Set balanced posture for ${clean}.\n2. Perform controlled reps.`,
      trap: `• Rushing reps during ${clean}.`,
      science: `Auto-mapped from free-exercise-db (${slug}).`,
      isCustom: true
    };
  }


  const VALID_14_MUSCLES = [
    'quads', 'hamstrings', 'glutes', 'lats', 'upper_back',
    'chest', 'front_delts', 'side_delts', 'rear_delts',
    'calves', 'tibialis', 'adductors', 'abductors', 'core'
  ];

  // Normalizes any legacy or incidental tag (including lower_back / erectors / hip_flexors) strictly onto the 14-key taxonomy
  function normalizeTo14Muscles(rawTags) {
    const aliasMap = {
      lower_back: ['hamstrings', 'glutes', 'core'],
      lumbar: ['hamstrings', 'glutes', 'core'],
      erectors: ['hamstrings', 'glutes', 'core'],
      hip_flexors: ['quads', 'core'],
      hips: ['glutes', 'abductors'],
      abs: ['core'],
      obliques: ['core'],
      traps: ['upper_back'],
      delts: ['side_delts'],
      deltoids: ['side_delts'],
      biceps: ['upper_back'],
      triceps: ['chest']
    };
    const out = [];
    (Array.isArray(rawTags) ? rawTags : []).forEach((tag) => {
      const clean = String(tag || '').trim().toLowerCase().replace(/\s+/g, '_');
      if (!clean) return;
      if (VALID_14_MUSCLES.includes(clean)) {
        if (!out.includes(clean)) out.push(clean);
      } else if (aliasMap[clean]) {
        aliasMap[clean].forEach((m) => {
          if (VALID_14_MUSCLES.includes(m) && !out.includes(m)) out.push(m);
        });
      }
    });
    return out;
  }

  const ACTIVITY_PRESETS = [
    {
      match: /flag\s*football|touch\s*football|football/i,
      label: 'Flag Football',
      regions: ['hamstrings', 'calves', 'adductors', 'glutes'],
      impactLevel: 'high',
      systemicLoad: 'high',
      injuryRiskFlags: ['sprinting', 'cutting', 'acceleration_decel']
    },
    {
      match: /basketball|hoops|pickup/i,
      label: 'Pickup Basketball',
      regions: ['quads', 'calves', 'glutes', 'abductors'],
      impactLevel: 'high',
      systemicLoad: 'high',
      injuryRiskFlags: ['cutting', 'jump_landing']
    },
    {
      match: /sled|sledding|snow\s*play|toboggan/i,
      label: 'Snow Sledding',
      regions: ['quads', 'glutes', 'calves', 'core'],
      impactLevel: 'moderate',
      systemicLoad: 'moderate',
      injuryRiskFlags: ['hill_climb_fatigue', 'cold_tissue', 'twisting_bracing']
    },
    {
      match: /hik(e|ing)|trail|canyon|mountain/i,
      label: 'Trail Hike',
      regions: ['quads', 'glutes', 'calves', 'hamstrings'],
      impactLevel: 'moderate',
      systemicLoad: 'moderate',
      injuryRiskFlags: ['eccentric_descent', 'ankle_stability']
    },
    {
      match: /yard|shovel|raking|hauling|lumber|wood|trim/i,
      label: 'Yard / Outdoor Labor',
      regions: ['lats', 'upper_back', 'core', 'glutes'],
      impactLevel: 'moderate',
      systemicLoad: 'moderate',
      injuryRiskFlags: ['repetitive_bracing', 'grip_posture']
    }
  ];

  function inferActivityProfile(label, durationMin = 30, perceivedRpe = 7, notes = '') {
    const combined = `${label || ''} ${notes || ''}`.trim();
    const dur = Math.max(5, Number(durationMin) || 30);
    const rpe = Math.max(1, Math.min(10, Number(perceivedRpe) || 7));

    for (const preset of ACTIVITY_PRESETS) {
      if (preset.match.test(combined)) {
        const regions = normalizeTo14Muscles(preset.regions);
        let systemicLoad = preset.systemicLoad;
        if (dur >= 60 || rpe >= 8.5) systemicLoad = 'high';
        else if (dur <= 20 && rpe <= 6.5) systemicLoad = 'low';
        return {
          regions,
          impactLevel: preset.impactLevel,
          systemicLoad,
          injuryRiskFlags: [...preset.injuryRiskFlags],
          notes: String(notes || '').trim()
        };
      }
    }

    const inferredMovers = inferMoversFromText(combined, '');
    const regions = normalizeTo14Muscles([...(inferredMovers.primaryMovers || []), ...(inferredMovers.secondaryMovers || [])]).slice(0, 4);
    const highImpact = /run|sprint|jump|climb|sled|football|basketball|ski|sport/i.test(combined) || rpe >= 8.0;
    const highSystemic = dur >= 50 || rpe >= 8.0;
    return {
      regions: regions.length ? regions : ['core', 'glutes'],
      impactLevel: highImpact ? 'high' : (dur >= 25 ? 'moderate' : 'low'),
      systemicLoad: highSystemic ? 'high' : (dur >= 25 || rpe >= 6.5 ? 'moderate' : 'low'),
      injuryRiskFlags: highImpact ? ['dynamic_load'] : ['general_activity'],
      notes: String(notes || '').trim()
    };
  }

  global.BasementExercises = {
    PHOTO_CDN,
    MUSCLE_TAXONOMY_LABELS,
    VALID_14_MUSCLES,
    normalizeTo14Muscles,
    ACTIVITY_PRESETS,
    inferActivityProfile,
    BASE_EXERCISES,
    inferMoversFromText,
    fetchFullDb,
    mergeIntoLiftDb,
    mergeIntoCatalogArray,
    resolveExerciseAsync
  };
})(window);
