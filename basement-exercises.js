/**
 * Basement Lab · Canonical Exercise Catalog & 14-Muscle Taxonomy (v7.3 — 130 Exercises)
 * 70 Dumbbell, 30 Bodyweight, and 30 Resistance Band exercises with verified free-exercise-db slugs,
 * 14-muscle taxonomy normalization, and array-safe custom_catalog merging (matching BasementDB).
 */
(function (global) {
  'use strict';

  const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
  const DB_INDEX_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';

  const MUSCLE_TAXONOMY = {
    quads: 'Quadriceps',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    lats: 'Lats',
    upper_back: 'Upper Back & Traps',
    chest: 'Chest (Pecs)',
    front_delts: 'Front Delts',
    side_delts: 'Side Delts',
    rear_delts: 'Rear Delts',
    calves: 'Calves (Gastroc/Soleus)',
    tibialis: 'Tibialis Anterior',
    adductors: 'Adductors (Inner Thigh)',
    abductors: 'Abductors (Glute Med)',
    core: 'Core & Obliques'
  };

  const SLUG_CORRECTIONS = {
    'Banded_Clamshell': 'Groiners',
    'Clamshell': 'Groiners',
    'Side_Lying_Hip_Abduction': 'Thigh_Abductor',
    'Bodyweight_Side-Lying_Hip_Abduction': 'Thigh_Abductor',
    'Tibialis_Raise': 'Ankle_Circles',
    'Wall_Tibialis_Raise': 'Ankle_Circles',
    'Dumbbell_Tibialis_Raise': 'Ankle_Circles',
    'Suitcase_Carry': 'Dumbbell_Side_Bend',
    'Dumbbell_Suitcase_Carry': 'Dumbbell_Side_Bend',
    'Copenhagen_Side_Plank': 'Side_Bridge'
  };

  const BASE_EXERCISES = [
  {
    "id": "dumbbell_goblet_squat",
    "name": "Dumbbell Goblet Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Goblet_Squat",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "core",
      "adductors"
    ],
    "quickCue": "Elbows inside knees at the bottom; drive the floor apart with your mid-foot.",
    "topCue": "Hold single dumbbell vertically tight to sternum with elbows tucked down.",
    "bottomCue": "Descend between knees until hip crease drops below knee level with upright torso.",
    "cue": [
      "Cup top bell of a single dumbbell against your chest with elbows tucked tight.",
      "Set feet slightly wider than shoulder-width with toes angled 15\u201320 degrees out.",
      "Sit straight down between your hips while keeping chest proud and heels planted.",
      "Drive through mid-foot to full hip extension without letting knees cave inward."
    ],
    "trap": "The 'Elbows-Flare' Trap: Letting elbows flare out pulls the torso forward and dumps load into the low back.",
    "science": "Front-loaded goblet positioning shifts center of mass forward, allowing deep knee flexion with minimal lumbar shear.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_bulgarian_split_squat",
    "name": "Dumbbell Bulgarian Split Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "adductors",
      "abductors"
    ],
    "quickCue": "Drop straight down toward the rear knee; keep 80% of load on the front mid-foot.",
    "topCue": "Front foot planted firmly 24\u201330 inches ahead of bench; rear laces resting softly on pad.",
    "bottomCue": "Lower back knee toward floor until front thigh is parallel, shin slightly forward.",
    "cue": [
      "Place top of back foot on bench behind you and hop front foot out to a balanced stride.",
      "Hold dumbbells at arms' length with shoulders packed down and torso angled 10 degrees forward.",
      "Lower straight down until your front thigh reaches parallel and rear knee hovers above floor.",
      "Push through the front heel and big-toe knuckle to stand without pushing off the rear bench."
    ],
    "trap": "The 'Tightrope Stance' Trap: Placing feet inline kills lateral stability and forces hip wobble.",
    "science": "Unilateral split loading delivers high mechanical tension to quads and glutes even under a 50-lb dumbbell ceiling.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_romanian_deadlift",
    "name": "Dumbbell Romanian Deadlift",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Romanian_Deadlift_With_Dumbbells",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Push hips straight back until hamstrings stop moving\u2014stop before your spine rounds.",
    "topCue": "Stand tall with dumbbells resting against front of thighs, knees unlocked 15 degrees.",
    "bottomCue": "Hinge hips backward until bells reach mid-shin with flat back and loaded hamstrings.",
    "cue": [
      "Hold dumbbells in front of thighs with lats engaged as if squeezing oranges in armpits.",
      "Unlock knees slightly and keep that exact knee angle frozen throughout the entire set.",
      "Push glutes straight toward the wall behind you while shaving bells down your thighs.",
      "Snap hips forward to stand tall as soon as hamstring stretch peaks\u2014never round the lumbar spine."
    ],
    "trap": "The 'Squatting the Hinge' Trap: Bending the knees deeper past mid-shin turns a hamstring hinge into a half-squat.",
    "science": "Long-length hamstring loading creates superior hypertrophy stimulus and protects against sprint/run strains.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_walking_lunge",
    "name": "Dumbbell Walking Lunge",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "adductors",
      "abductors",
      "calves"
    ],
    "quickCue": "Step onto train tracks, kiss back knee softly, and drive forward through front heel.",
    "topCue": "Stand tall holding dumbbells at sides with braced ribs and eyes fixed 10 feet ahead.",
    "bottomCue": "Both knees bent at 90 degrees with rear knee hovering 1 inch above the floor.",
    "cue": [
      "Hold dumbbells at arms' length and brace your midsection before taking your first stride.",
      "Step forward hip-width apart and lower hips smoothly until both knees reach 90 degrees.",
      "Keep front knee tracking over second and third toes without collapsing inward.",
      "Drive through front mid-foot to bring trail leg through into the next controlled step."
    ],
    "trap": "The 'Crash Landing' Trap: Dropping uncontrolled onto the rear kneecap or slamming the front heel.",
    "science": "Dynamic single-leg deceleration trains hip-knee frontal-plane stability essential for running longevity.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_reverse_lunge",
    "name": "Dumbbell Reverse Lunge",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Rear_Lunge",
    "primaryMovers": [
      "glutes",
      "quads"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Step back softly onto the ball of your foot while keeping your front shin vertical.",
    "topCue": "Feet hip-width apart, dumbbells hanging at sides, ribcage stacked over pelvis.",
    "bottomCue": "Front thigh parallel to floor with vertical shin and slight forward torso lean.",
    "cue": [
      "Stand tall holding dumbbells at your sides and shift weight onto your lead leg.",
      "Step one foot backward onto the ball of the foot, keeping hip-width spacing.",
      "Lower back knee toward the floor while hinging torso slightly over the front thigh.",
      "Drive exclusively through the front mid-foot to return to standing."
    ],
    "trap": "The 'Rear-Foot Push-Off' Trap: Springing off the back toes instead of pulling up with the front glute.",
    "science": "Stepping backward eliminates anterior shear on the patellar tendon compared to forward lunges.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_front_foot_elevated_split_squat",
    "name": "Dumbbell Front-Foot Elevated Split Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "adductors",
      "calves"
    ],
    "quickCue": "Drive knee forward over toes to maximize deep quad stretch at the bottom.",
    "topCue": "Front foot flat on a 2\u20134 inch weight plate or step; rear ball of foot on floor.",
    "bottomCue": "Front hamstring covers calf at bottom while front heel stays glued to the step.",
    "cue": [
      "Place front foot flat on a sturdy 2\u20134 inch riser and step rear foot back into a split stance.",
      "Hold dumbbells at sides with chest upright and core braced.",
      "Let front knee travel forward over toes as you sink hips straight down into deep flexion.",
      "Press through the entire front foot to return to lockout without locking the knee aggressively."
    ],
    "trap": "The 'Heel Lift' Trap: Rising onto the front toes reduces ankle dorsiflexion and unloads the glute.",
    "science": "Elevating the front foot unlocks extra hip and knee range of motion without needing heavier dumbbells.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_sumo_squat",
    "name": "Dumbbell Sumo Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Squat",
    "primaryMovers": [
      "adductors",
      "glutes",
      "quads"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Push knees wide over toes while keeping torso upright like sliding down a wall.",
    "topCue": "Wide stance (1.5x shoulder width), toes turned out 35\u201345 degrees, single heavy dumbbell held vertically.",
    "bottomCue": "Thighs parallel to floor with shins vertical and knees aligned over middle toes.",
    "cue": [
      "Take a wide stance with toes angled 35\u201345 degrees outward and hold one heavy dumbbell between thighs.",
      "Brace your core and keep your torso as vertical as possible as you descend.",
      "Actively press knees outward in line with your toes throughout the descent.",
      "Squeeze inner thighs and glutes to drive back up to standing."
    ],
    "trap": "The 'Good-Morning Sumo' Trap: Folding chest forward over the dumbbell instead of dropping hips straight down.",
    "science": "Wide external hip rotation shifts emphasis onto adductor magnus and medial quads.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_step_up",
    "name": "Dumbbell Step-Up",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Step_Ups",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors",
      "calves"
    ],
    "quickCue": "Control the 3-second lowering phase\u2014never drop like a stone off the bench.",
    "topCue": "Whole working foot planted flat on bench; rear toes pulled up (dorsiflexed) on floor.",
    "bottomCue": "Standing tall on top of bench with working hip and knee fully extended.",
    "cue": [
      "Place your entire working foot flat on a sturdy bench with dumbbells at your sides.",
      "Pull the toes of your floor foot up toward your shin so you cannot push off the back calf.",
      "Lean torso slightly forward over the bench foot and drive through the heel to stand tall.",
      "Take a full 3 seconds to lower your trailing heel softly back to the floor."
    ],
    "trap": "The 'Back-Leg Vault' Trap: Pushing off the bottom ankle turns the top leg into a passenger.",
    "science": "Dorsiflexing the trail ankle isolates the working quad and glute through full hip extension.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_hip_thrust",
    "name": "Dumbbell Hip Thrust",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Barbell_Hip_Thrust",
    "primaryMovers": [
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "core"
    ],
    "quickCue": "Tuck chin to chest and scoop pelvis under at the top\u2014never hyperextend your low back.",
    "topCue": "Shoulder blades anchored across bench edge, knees bent 90 degrees, heavy dumbbell padded across hip crease.",
    "bottomCue": "Shins vertical, torso parallel to floor, and glutes squeezed hard at full hip extension.",
    "cue": [
      "Rest lower shoulder blades against a bench with a heavy dumbbell resting across your hip crease.",
      "Plant feet flat hip-width apart so shins are vertical when hips reach the top.",
      "Keep ribs tucked down and eyes forward as you drive heels into the floor to lift hips.",
      "Hold peak glute squeeze for 2 seconds at the top without arching your lumbar spine."
    ],
    "trap": "The 'Rib-Flare Overarch' Trap: Flaring ribs upward hyperextends the lumbar spine instead of extending the hips.",
    "science": "Horizontal vector loading peaks gluteus maximus activation right at shortened lockout.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_single_leg_romanian_deadlift",
    "name": "Dumbbell Single-Leg Romanian Deadlift",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Single-Leg_Deadlift",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "abductors",
      "adductors",
      "core",
      "calves"
    ],
    "quickCue": "Keep belt buckle pointing straight at the floor\u2014do not let the lifted hip open up.",
    "topCue": "Standing tall on one slightly bent leg with dumbbell held in opposite hand.",
    "bottomCue": "Torso and back leg form a straight horizontal line parallel to the floor.",
    "cue": [
      "Stand on your working leg with knee unlocked 15 degrees and hold a dumbbell in the opposite hand.",
      "Hinge at the hip by reaching your free heel straight back toward the wall behind you.",
      "Keep both hip bones square to the ground as the dumbbell lowers toward mid-shin.",
      "Drive working heel into the floor and squeeze glute to pull torso back upright."
    ],
    "trap": "The 'Hip Airplane Open' Trap: Rotating the elevated hip upward unloads the stance glute medius.",
    "science": "Contralateral loading forces glute medius and deep rotators to stabilize the pelvis against rotation.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_curtsy_lunge",
    "name": "Dumbbell Curtsy Lunge",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "glutes",
      "abductors"
    ],
    "secondaryMovers": [
      "quads",
      "adductors"
    ],
    "quickCue": "Keep front knee pointed straight ahead while back foot crosses softly behind.",
    "topCue": "Feet hip-width apart, dumbbells held at sides, hips square to the front wall.",
    "bottomCue": "Back leg crossed behind stance leg with both knees bent 90 degrees and front knee tracking over toes.",
    "cue": [
      "Stand tall holding dumbbells at sides with feet hip-width apart.",
      "Step your right foot diagonally behind your left leg as if performing a curtsy.",
      "Lower hips straight down until your left thigh is parallel to the floor while keeping pelvis square.",
      "Push through your front heel to return to start without twisting your front knee."
    ],
    "trap": "The 'Knee Twist' Trap: Letting the front knee cave inward across the big toe stresses the medial meniscus.",
    "science": "Cross-body hip adduction stretches the gluteus medius under load for deep lateral hip hypertrophy.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_b_stance_romanian_deadlift",
    "name": "Dumbbell B-Stance Romanian Deadlift",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Romanian_Deadlift_With_Dumbbells",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "core",
      "upper_back"
    ],
    "quickCue": "Keep 85% of weight on the front heel; back toe acts strictly as a kickstand.",
    "topCue": "Front foot flat, rear foot staggered 12 inches back on toes, dumbbells at front of thighs.",
    "bottomCue": "Hips pushed far back with flat spine and deep stretch in the lead hamstring.",
    "cue": [
      "Set working foot flat and place opposite toes 12 inches behind in a narrow kickstand stance.",
      "Hold dumbbells against thighs with shoulders retracted and knees slightly bent.",
      "Push hips straight backward while keeping almost all bodyweight over the lead heel.",
      "Drive hips forward to stand tall once lead hamstring reaches full tension."
    ],
    "trap": "The '50/50 Split' Trap: Sharing weight evenly between both feet defeats the unilateral overload.",
    "science": "B-stance stability allows pushing a single hamstring near failure using standard 50-lb dumbbells.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_suitcase_squat",
    "name": "Dumbbell Suitcase Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Squat",
    "primaryMovers": [
      "quads",
      "glutes",
      "core"
    ],
    "secondaryMovers": [
      "abductors"
    ],
    "quickCue": "Refuse to lean toward the loaded side\u2014keep shoulders completely level.",
    "topCue": "Single heavy dumbbell held at one side like a suitcase, feet shoulder-width apart.",
    "bottomCue": "Deep squat depth with spine strictly vertical and obliques bracing against lateral pull.",
    "cue": [
      "Hold a single heavy dumbbell at your right side while keeping your left arm free for balance.",
      "Brace your obliques hard so your torso does not tilt toward the dumbbell.",
      "Squat to parallel or below while keeping knees tracking evenly over toes.",
      "Drive evenly through both feet to stand tall without shifting hips sideways."
    ],
    "trap": "The 'Side-Bend Lean' Trap: Letting the loaded shoulder dip turns the squat into a lateral spine bend.",
    "science": "Asymmetric lower-body loading trains quadratus lumborum and obliques alongside quad strength.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_heel_elevated_cyclist_squat",
    "name": "Dumbbell Heel-Elevated Cyclist Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Squat",
    "primaryMovers": [
      "quads"
    ],
    "secondaryMovers": [
      "glutes",
      "core"
    ],
    "quickCue": "Keep torso upright and ride knees forward over toes for pure quad tension.",
    "topCue": "Heels elevated 1.5\u20132 inches on plates/wedge, feet narrow (6\u20138 inches apart), dumbbells at sides.",
    "bottomCue": "Hams-to-calves bottom position with upright torso and constant quad tension.",
    "cue": [
      "Elevate heels 1.5\u20132 inches on a wedge or plates with feet spaced 6\u20138 inches apart.",
      "Hold dumbbells at your sides with chest lifted and core braced.",
      "Bend knees forward and sit straight down until hamstrings rest against calves.",
      "Drive up stopping just short of full knee lockout to maintain continuous quad tension."
    ],
    "trap": "The 'Hip-Hinge Escape' Trap: Pushing hips backward shifts tension off the quads and onto the glutes.",
    "science": "Heel elevation removes ankle mobility limits and maximizes knee flexion moment for vastus lateralis growth.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_stiff_leg_deadlift",
    "name": "Dumbbell Stiff-Leg Deadlift",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Stiff-Legged_Dumbbell_Deadlift",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Keep shins strictly vertical as bells travel slightly out in front of mid-foot.",
    "topCue": "Feet hip-width apart, knees nearly straight (5-degree soft unlock), dumbbells in front.",
    "bottomCue": "Torso near parallel to floor with vertical shins and maximum hamstring elongation.",
    "cue": [
      "Stand with feet hip-width apart and hold dumbbells in front of thighs with a 5-degree knee unlock.",
      "Keep shins completely vertical as you hinge forward at the hips.",
      "Lower dumbbells straight down toward the tops of your feet until hamstrings reach full stretch.",
      "Contract glutes and hamstrings to pull torso upright without jerking the lower back."
    ],
    "trap": "The 'Rounded Upper Back' Trap: Reaching for the floor by rounding thoracic spine instead of hinging hips.",
    "science": "Minimal knee bend increases hamstring moment arm, maximizing distal and proximal tendon loading.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_lateral_lunge",
    "name": "Dumbbell Lateral Lunge",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "adductors",
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Sit your hip back into the stepping leg like sitting into a chair behind you.",
    "topCue": "Feet together, dumbbells framing the lead knee, trail leg straight.",
    "bottomCue": "Stepping thigh parallel to floor, trail leg straight with inner foot planted, torso hinged slightly.",
    "cue": [
      "Stand tall holding dumbbells at your sides with feet together.",
      "Take a wide step directly to the side, keeping both feet pointing straight ahead.",
      "Push your hips backward and bend the stepping knee while keeping the opposite leg straight.",
      "Drive forcefully off the outside edge of the bent foot to return to center."
    ],
    "trap": "The 'Knee-Forward Dive' Trap: Letting the stepping knee shoot inward while the trail heel rolls up.",
    "science": "Frontal-plane lunging builds groin resilience and hip mobility often missed by sagittal gym training.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_glute_bridge",
    "name": "Dumbbell Glute Bridge",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Barbell_Glute_Bridge",
    "primaryMovers": [
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "core"
    ],
    "quickCue": "Drive through heels and exhale hard at the top to lock ribs down.",
    "topCue": "Lying flat on floor, knees bent 90 degrees, dumbbell held across hip crease.",
    "bottomCue": "Straight line from shoulders through hips to knees with full glute contraction.",
    "cue": [
      "Lie on your back with knees bent, feet flat hip-width apart, and a dumbbell across your hips.",
      "Press low back flat into the floor to set a neutral pelvis before lifting.",
      "Drive through your heels to raise hips until torso and thighs form a straight line.",
      "Pause 2 seconds at the top squeezing glutes before lowering under control."
    ],
    "trap": "The 'Hamstring Cramp' Trap: Placing feet too far from glutes overloads hamstrings instead of glutes.",
    "science": "Floor-supported bridging isolates hip extension cleanly without bench setup or lumbar hyperextension.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_kickstand_squat",
    "name": "Dumbbell Kickstand Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Squat",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "adductors",
      "core"
    ],
    "quickCue": "Keep 80% of weight on the flat lead foot; rear toe only balances you.",
    "topCue": "Lead foot flat, trail toe aligned beside lead heel, dumbbells held at sides.",
    "bottomCue": "Deep single-leg squat depth with upright torso and lead knee tracking over toes.",
    "cue": [
      "Place your working foot flat and set your other foot slightly behind on its tiptoe.",
      "Hold dumbbells at your sides and shift 80% of your bodyweight onto the flat foot.",
      "Squat straight down until your working thigh reaches parallel.",
      "Drive through the working mid-foot to stand tall without pushing off the kickstand toes."
    ],
    "trap": "The 'Equal Weight' Trap: Dropping the rear heel turns the movement into a standard bilateral squat.",
    "science": "Bridges the gap between bilateral squats and full single-leg pistols while overloading 50-lb dumbbells.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_cossack_squat",
    "name": "Dumbbell Cossack Squat",
    "category": "Lower",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Squat",
    "primaryMovers": [
      "adductors",
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Keep working heel glued to the floor while opposite toes point straight to the ceiling.",
    "topCue": "Extra-wide stance, single dumbbell held goblet-style at chest.",
    "bottomCue": "Deep single-leg squat on one side while straight leg rests on heel with toes up.",
    "cue": [
      "Take a wide stance with toes angled slightly outward and cup a dumbbell at your chest.",
      "Shift weight onto your right leg and sink hips deep toward your right heel.",
      "Let your left leg straighten completely and pivot onto the left heel with toes pointing up.",
      "Drive through your right mid-foot to rise and alternate smoothly to the left side."
    ],
    "trap": "The 'Heel Pop' Trap: Lifting the working heel onto the toes indicates tight ankles\u2014widen stance slightly.",
    "science": "Combines deep end-range hip mobility with loaded adductor and unilateral quad strength.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_flat_bench_press",
    "name": "Dumbbell Flat Bench Press",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Bench_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Tuck elbows at a 45-degree arrow angle and touch dumbbells softly outside nipples.",
    "topCue": "Dumbbells pressed straight over mid-chest, shoulder blades retracted and depressed into bench.",
    "bottomCue": "Elbows bent 45 degrees from torso, forearms vertical, dumbbells at chest level with deep pec stretch.",
    "cue": [
      "Sit on bench with dumbbells on thighs, kick them back as you lie down, and pack shoulder blades together.",
      "Set feet flat and maintain a natural athletic arch under your lower back.",
      "Lower dumbbells for 3 seconds with elbows angled 45 degrees from your ribs until bells touch outer chest.",
      "Press dumbbells up and slightly inward in a smooth arc without clanking them together."
    ],
    "trap": "The '90-Degree T-Flare' Trap: Flaring elbows straight out to the sides impinges the anterior shoulder capsule.",
    "science": "Independent dumbbell paths allow natural shoulder adduction and deeper pec stretch than a straight barbell.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_incline_bench_press",
    "name": "Dumbbell Incline Bench Press",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Incline_Dumbbell_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Set bench to 30 degrees\u2014not 45\u2014so upper pecs do the work instead of front delts.",
    "topCue": "Bench angled 30 degrees, bells stacked over upper chest, wrists neutral and stacked over elbows.",
    "bottomCue": "Forearms perpendicular to floor at bottom with elbows tucked 45 degrees below shoulders.",
    "cue": [
      "Set adjustable bench to a 30-degree incline (first or second notch) and retract shoulder blades.",
      "Press dumbbells straight above your collarbone with wrists stacked straight over forearms.",
      "Lower slowly until dumbbells reach upper chest level with elbows tucked at 45 degrees.",
      "Drive bells back up over your upper chest while keeping glutes and upper back glued to pad."
    ],
    "trap": "The 'Too-Steep Bench' Trap: Setting the bench to 45\u201360 degrees shifts tension from clavicular pecs to delts.",
    "science": "A 30-degree incline maximizes clavicular pectoralis major fiber alignment while sparing the AC joint.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_neutral_grip_floor_press",
    "name": "Dumbbell Neutral-Grip Floor Press",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Floor_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pause 2 full seconds with triceps resting flat on the floor\u2014kill all momentum.",
    "topCue": "Lying flat on floor, knees bent, palms facing each other (neutral grip), bells over mid-chest.",
    "bottomCue": "Upper arms resting gently on floor at 45 degrees with forearms strictly vertical.",
    "cue": [
      "Lie flat on the floor with knees bent and hold dumbbells with palms facing each other.",
      "Lower dumbbells under control until the backs of your upper arms touch the floor.",
      "Pause for 2 full seconds on the floor without relaxing shoulder tightness.",
      "Press dumbbells explosively back to lockout over mid-chest."
    ],
    "trap": "The 'Elbow Bounce' Trap: Bouncing elbows off the floor risks ulnar nerve irritation and kills dead-stop power.",
    "science": "Floor range-of-motion stop protects anterior shoulder capsules while overloading triceps and mid-range press.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_incline_fly",
    "name": "Dumbbell Incline Fly",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Incline_Dumbbell_Flyes",
    "primaryMovers": [
      "chest"
    ],
    "secondaryMovers": [
      "front_delts"
    ],
    "quickCue": "Keep a fixed 15-degree bend in your elbows\u2014open like hugging a giant barrel.",
    "topCue": "Bench at 30 degrees, palms facing each other, soft 15-degree elbow bend locked in.",
    "bottomCue": "Arms opened wide until hands align with chest height\u2014never drop elbows below bench level.",
    "cue": [
      "Lie on a 30-degree incline bench holding dumbbells over chest with palms facing inward.",
      "Set a slight 15-degree bend in your elbows and freeze that angle for the entire set.",
      "Open arms wide in a smooth arc until you feel a deep stretch across your upper chest.",
      "Squeeze pecs to bring dumbbells back together over your sternum without straightening arms."
    ],
    "trap": "The 'Over-Stretch Drop' Trap: Dropping elbows far below the bench places excessive strain on the biceps tendon.",
    "science": "Loaded long-length pec stretching stimulates stretch-mediated hypertrophy even with moderate weights.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_squeeze_press",
    "name": "Dumbbell Squeeze Press",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Bench_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Crush the dumbbells together as hard as possible on every inch up and down.",
    "topCue": "Hex or round dumbbells pressed together tightly over sternum with neutral palms.",
    "bottomCue": "Dumbbells touching centerline of chest while maintaining constant inward crushing pressure.",
    "cue": [
      "Lie on a flat bench and press two dumbbells firmly together directly over your chest.",
      "Maintain maximum inward squeeze between the bells throughout the entire repetition.",
      "Lower the joined dumbbells slowly down to your sternum with elbows tucked close to ribs.",
      "Press straight back up while continuing to crush the bells together."
    ],
    "trap": "The 'Relaxed Grip' Trap: Letting the dumbbells drift apart removes the isometric adduction stimulus.",
    "science": "Constant inward force maximizes motor-unit recruitment in the sternal pecs with lighter dumbbells.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_close_grip_press",
    "name": "Dumbbell Close-Grip Press",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Close-Grip_Dumbbell_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep elbows skimming your ribs and drive through the heels of your palms.",
    "topCue": "Flat bench, dumbbells held parallel 4 inches apart over chest, elbows tucked tight.",
    "bottomCue": "Dumbbells beside lower ribs with elbows tucked close to torso and forearms vertical.",
    "cue": [
      "Lie on a flat bench holding dumbbells with palms facing each other, spaced 4 inches apart.",
      "Keep elbows tucked close to your sides as you lower the bells down to your lower ribs.",
      "Pause briefly at the bottom while keeping triceps loaded and wrists straight.",
      "Press straight up to full elbow extension."
    ],
    "trap": "The 'Elbow Flare' Trap: Letting elbows wing outward shifts work away from triceps and inner pecs.",
    "science": "Neutral-grip close pressing builds pressing lockout strength with zero wrist torque.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_pullover",
    "name": "Dumbbell Pullover",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Bent-Arm_Dumbbell_Pullover",
    "primaryMovers": [
      "chest",
      "lats"
    ],
    "secondaryMovers": [
      "core",
      "upper_back"
    ],
    "quickCue": "Keep ribs pulled down toward pelvis\u2014do not arch your back to reach farther.",
    "topCue": "Upper back resting across bench (or flat on bench), hands cupping one dumbbell overhead.",
    "bottomCue": "Arms extended behind head to ear level with ribs anchored and deep lat/pec stretch.",
    "cue": [
      "Lie on a bench holding a single dumbbell with both hands forming a diamond under the top plate.",
      "Keep elbows slightly bent and brace your abs so your lower back stays flat.",
      "Lower the dumbbell slowly in an arc behind your head until biceps align with ears.",
      "Pull the dumbbell back over your chest by squeezing lats and lower pecs together."
    ],
    "trap": "The 'Lumbar Arch' Trap: Flaring ribs upward fakes shoulder flexion while unloading the lats.",
    "science": "Trains shoulder extension across a huge arc, hitting both sternal pecs and lats simultaneously.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_overhead_triceps_extension",
    "name": "Dumbbell Overhead Triceps Extension",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_One-Arm_Triceps_Extension",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "core",
      "upper_back"
    ],
    "quickCue": "Point elbows straight at the ceiling and lower the bell behind your neck.",
    "topCue": "Seated or standing tall, single dumbbell cupped overhead with both hands, ribs braced.",
    "bottomCue": "Elbows pointed up and forward, forearms dropped behind head for maximum triceps stretch.",
    "cue": [
      "Sit tall on a bench with back support and hold one dumbbell overhead with both hands.",
      "Keep upper arms vertical and elbows pointed forward rather than flaring wide.",
      "Lower the dumbbell slowly behind your head until forearms touch biceps.",
      "Extend elbows smoothly back to lockout without flaring ribs."
    ],
    "trap": "The 'Rib-Cage Flare' Trap: Leaning back and flaring ribs compensates for tight lats.",
    "science": "Overhead shoulder flexion stretches the long head of the triceps for superior arm hypertrophy.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_skull_crusher",
    "name": "Dumbbell Skull Crusher",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lying_Triceps_Extension",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Angle upper arms 10 degrees back behind vertical to keep tension at the top.",
    "topCue": "Lying flat on bench, dumbbells held overhead with palms facing each other.",
    "bottomCue": "Dumbbells lowered beside ears/temples with elbows stationary and angled slightly back.",
    "cue": [
      "Lie on a flat bench holding dumbbells overhead with a neutral grip.",
      "Tilt your upper arms 10 degrees back toward the wall behind your head and freeze them there.",
      "Bend strictly at the elbows to lower the bells beside your temples.",
      "Extend elbows back to the angled start position while keeping upper arms still."
    ],
    "trap": "The 'Vertical-Arm Rest' Trap: Pressing straight to vertical lets joints stack and removes triceps tension.",
    "science": "Slight backward upper-arm angle keeps continuous torque on the triceps through full extension.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_triceps_kickback",
    "name": "Dumbbell Triceps Kickback",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Tricep_Dumbbell_Kickback",
    "primaryMovers": [
      "rear_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Pin your elbows higher than your torso and squeeze for 1 second at full lockout.",
    "topCue": "Hinged forward 45 degrees with flat back, upper arms pinned parallel to torso.",
    "bottomCue": "Elbows fully straightened behind torso with palms facing inward and triceps contracted.",
    "cue": [
      "Hinge forward at the hips to 45 degrees with a flat back and dumbbells at your sides.",
      "Row elbows up until upper arms are parallel to the floor and lock them in place.",
      "Extend forearms straight back until arms are completely straight.",
      "Pause 1 second at peak contraction before lowering forearms to 90 degrees."
    ],
    "trap": "The 'Pendulum Swing' Trap: Dropping elbows and swinging weights with momentum eliminates peak tension.",
    "science": "Maximizes shortened-position triceps activation when upper arms stay locked parallel to the floor.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_incline_press_&_hold_isometric",
    "name": "Dumbbell Incline Press & Hold (Isometric)",
    "category": "Upper Push",
    "equipment": "Dumbbell",
    "slug": "Incline_Dumbbell_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Hold one bell 2 inches off your chest while the other arm presses cleanly.",
    "topCue": "30-degree incline bench, one bell locked overhead, opposite bell hovering 2 inches above chest.",
    "bottomCue": "Alternating presses while non-working arm maintains strict isometric tension at the bottom.",
    "cue": [
      "Set bench to 30 degrees and press both dumbbells up over your upper chest.",
      "Lower the left dumbbell to 2 inches above your upper chest and hold it motionless.",
      "Perform 1 controlled press with the right arm, then switch roles.",
      "Keep shoulder blades pinned to the bench and core braced throughout."
    ],
    "trap": "The 'Resting on Chest' Trap: Letting the paused dumbbell rest on the pec removes the isometric load.",
    "science": "Extends time under tension and anti-rotation core demand without needing heavier weights.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_chest_supported_row",
    "name": "Dumbbell Chest-Supported Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Incline_Row",
    "primaryMovers": [
      "upper_back",
      "lats",
      "rear_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Drive elbows toward your back pockets\u2014not straight up toward your ears.",
    "topCue": "Chest resting flat on a 30-degree incline bench, arms hanging straight down.",
    "bottomCue": "Elbows pulled past torso with shoulder blades squeezed together and chest still on pad.",
    "cue": [
      "Set bench to 30 degrees and lie chest-down with feet planted firmly on the floor.",
      "Let dumbbells hang straight down with palms facing each other or slightly pronated.",
      "Pull elbows back toward your hips while squeezing shoulder blades together at the top.",
      "Lower dumbbells for 3 seconds until shoulder blades protract fully at the bottom."
    ],
    "trap": "The 'Chest-Lift Heave' Trap: Lifting your chest off the pad uses lower-back momentum instead of upper back.",
    "science": "Bench support eliminates lumbar fatigue so you can train upper back and lats to true muscular failure.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_one_arm_row",
    "name": "Dumbbell One-Arm Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "One-Arm_Dumbbell_Row",
    "primaryMovers": [
      "lats",
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pull the dumbbell in an arc toward your hip pocket\u2014keep shoulders square to the floor.",
    "topCue": "One hand and knee supported on bench (or tripod stance), back flat parallel to floor.",
    "bottomCue": "Elbow driven past torso toward hip with dumbbell beside waist and zero torso twisting.",
    "cue": [
      "Place your left hand and left knee on a bench with your right foot planted wide on the floor.",
      "Keep your spine completely flat and parallel to the floor while holding a dumbbell in your right hand.",
      "Let the shoulder blade stretch downward at the bottom, then pull the bell in an arc toward your hip.",
      "Pause 1 second at the top before lowering under control."
    ],
    "trap": "The 'Lawnmower Twist' Trap: Rotating the torso open yanks the weight with momentum instead of the lat.",
    "science": "Tripod support allows heavy unilateral lat loading with minimal spinal compression.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_bent_over_row",
    "name": "Dumbbell Bent-Over Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Bent_Over_Two-Dumbbell_Row",
    "primaryMovers": [
      "lats",
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "hamstrings",
      "glutes",
      "core"
    ],
    "quickCue": "Hinge torso to 45 degrees and keep that exact back angle frozen from rep 1 to rep 12.",
    "topCue": "Hips hinged back, torso at 45 degrees, dumbbells hanging below shoulders.",
    "bottomCue": "Elbows pulled behind torso with shoulder blades retracted and neck neutral.",
    "cue": [
      "Stand with feet hip-width apart and hinge hips back until torso sits at a 45-degree angle.",
      "Brace your core and keep your gaze fixed 4 feet ahead on the floor.",
      "Row both dumbbells toward your lower ribs while squeezing shoulder blades together.",
      "Lower weights smoothly to full arm extension without rising out of your hip hinge."
    ],
    "trap": "The 'Stand-Up Row' Trap: Raising the torso upright turns a horizontal row into a standing shrug.",
    "science": "Trains thoracic extensors, lats, and posterior chain simultaneously in one athletic hinge.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_seal_row",
    "name": "Dumbbell Seal Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Incline_Row",
    "primaryMovers": [
      "upper_back",
      "lats",
      "rear_delts"
    ],
    "secondaryMovers": [],
    "quickCue": "Pull until dumbbells touch the underside of the bench with zero body English.",
    "topCue": "Lying prone on flat bench (elevated or arms angled cleanly), arms extended beneath.",
    "bottomCue": "Elbows driven straight up past torso with upper back contracted hard.",
    "cue": [
      "Lie face-down on a flat bench with chin just past the top edge and feet braced.",
      "Grab dumbbells from the floor with palms facing each other or pronated.",
      "Row elbows straight back until hands reach rib height without lifting hips or chest.",
      "Lower smoothly to a dead-stop stretch at the bottom."
    ],
    "trap": "The 'Neck Crane' Trap: Lifting the head up hyperextends the cervical spine.",
    "science": "Strict prone positioning forces pure scapular retraction and lat work with zero cheating.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_rear_delt_fly",
    "name": "Dumbbell Rear Delt Fly",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench",
    "primaryMovers": [
      "rear_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Sweep dumbbells out toward the walls\u2014think 'wide wings', not 'shrugging up'.",
    "topCue": "Seated at bench edge with chest resting on thighs (or chest-supported incline), palms facing in.",
    "bottomCue": "Arms swept out wide to shoulder height with soft elbow bend and shoulder blades down.",
    "cue": [
      "Sit on the end of a bench and fold torso onto your thighs so your back is parallel to the floor.",
      "Hold light dumbbells beneath your legs with palms facing each other and elbows softly bent.",
      "Sweep your arms outward in a wide arc until upper arms align with your shoulders.",
      "Lower slowly for 3 seconds without letting weights swing together at the bottom."
    ],
    "trap": "The 'Trap Takeover' Trap: Shrugging shoulders toward ears steals tension from the posterior deltoid.",
    "science": "Long-lever horizontal abduction isolates the rear delts to balance heavy pressing volume.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_supinated_biceps_curl",
    "name": "Dumbbell Supinated Biceps Curl",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Bicep_Curl",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pin elbows glued to your ribs and turn pinkies upward at the top.",
    "topCue": "Standing tall with dumbbells at sides, palms facing forward, elbows tucked.",
    "bottomCue": "Forearms flexed to shoulders with pinkies supinated higher than thumbs and elbows stationary.",
    "cue": [
      "Stand tall with feet hip-width apart, glutes braced, and dumbbells at your sides with palms forward.",
      "Lock your elbows against your ribs so they cannot drift forward during the curl.",
      "Curl the dumbbells upward while rotating your pinkies slightly inward at the top.",
      "Take 3 full seconds to lower the weights to complete elbow extension."
    ],
    "trap": "The 'Elbow-Forward Swing' Trap: Driving elbows forward recruits front delts and cuts biceps tension.",
    "science": "Full supination at peak flexion maximizes biceps brachii short- and long-head recruitment.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_hammer_curl",
    "name": "Dumbbell Hammer Curl",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Hammer_Curls",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep thumbs pointing straight up like holding hammers\u2014zero wrist twisting.",
    "topCue": "Standing tall with palms facing thighs (neutral grip) and elbows pinned to ribs.",
    "bottomCue": "Dumbbells curled to shoulder height with neutral wrists and zero torso sway.",
    "cue": [
      "Hold dumbbells at your sides with palms facing inward toward your thighs.",
      "Brace your abs and lock your upper arms vertically against your torso.",
      "Curl the dumbbells straight up toward your shoulders while keeping thumbs on top.",
      "Lower under control to full arm extension before starting the next rep."
    ],
    "trap": "The 'Body-Rock Momentum' Trap: Leaning backward to heave heavy dumbbells off the thighs.",
    "science": "Neutral grip aligns the brachioradialis and brachialis for elbow stability and forearm strength.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_incline_biceps_curl",
    "name": "Dumbbell Incline Biceps Curl",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Incline_Dumbbell_Curl",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [],
    "quickCue": "Keep elbows pointing straight at the floor behind your torso on every rep.",
    "topCue": "Seated against a 45\u201360 degree incline bench, arms hanging vertically behind torso.",
    "bottomCue": "Forearms curled up while upper arms remain perpendicular to the floor behind the body.",
    "cue": [
      "Set bench to 45\u201360 degrees and sit back with head and shoulders resting firmly on the pad.",
      "Let arms hang straight down behind your torso with palms facing forward.",
      "Curl dumbbells upward without letting your elbows swing forward.",
      "Lower slowly back to a full stretched hang at the bottom."
    ],
    "trap": "The 'Shoulder-Roll Forward' Trap: Rolling shoulders off the bench turns a stretched curl into a standard curl.",
    "science": "Shoulder extension places the long head of the biceps in a deep stretch for maximum hypertrophy.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_concentration_curl",
    "name": "Dumbbell Concentration Curl",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Concentration_Curls",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [],
    "quickCue": "Brace the back of your tricep firmly against your inner thigh\u2014zero swinging allowed.",
    "topCue": "Seated wide on bench, working elbow braced inside lower thigh, arm fully extended.",
    "bottomCue": "Dumbbell curled toward opposite shoulder with peak pinky supination.",
    "cue": [
      "Sit on a bench with legs wide and press the back of your working upper arm against your inner thigh.",
      "Start from a dead-hang extended arm with palm facing forward.",
      "Curl the dumbbell smoothly toward your shoulder without moving your upper arm.",
      "Lower for 3 seconds to full extension."
    ],
    "trap": "The 'Shoulder-Drop Heave' Trap: Dropping the torso down to meet the dumbbell.",
    "science": "Strict limb bracing eliminates momentum and isolates peak biceps contraction.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_renegade_row",
    "name": "Dumbbell Renegade Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Alternating_Renegade_Row",
    "primaryMovers": [
      "lats",
      "upper_back",
      "core"
    ],
    "secondaryMovers": [
      "chest",
      "front_delts",
      "rear_delts"
    ],
    "quickCue": "Widen your feet and freeze your belt buckle\u2014zero hip sway as one hand lifts.",
    "topCue": "High plank gripping hex dumbbells, feet set wider than shoulder-width, glutes squeezed.",
    "bottomCue": "One dumbbell rowed to hip while hips and shoulders remain completely square to floor.",
    "cue": [
      "Set two hex dumbbells shoulder-width apart on the floor and assume a high plank with wide feet.",
      "Brace abs and squeeze glutes so your hips stay level like a tabletop.",
      "Press firmly into the floor with your left hand while rowing the right dumbbell to your hip.",
      "Place the dumbbell softly back down and repeat on the opposite side without swaying."
    ],
    "trap": "The 'Hip-Twist Roll' Trap: Rotating one hip toward the ceiling eliminates the anti-rotation core challenge.",
    "science": "Combines horizontal pulling with intense anti-rotation oblique and anterior-core stability.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_meadows_t_bar_angle_row",
    "name": "Dumbbell Meadows / T-Bar Angle Row",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "One-Arm_Dumbbell_Row",
    "primaryMovers": [
      "lats",
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Flare your elbow slightly out at 60 degrees to target upper lats and teres major.",
    "topCue": "Staggered athletic stance with forearm braced on lead thigh, dumbbell held pronated.",
    "bottomCue": "Elbow driven out and back at 60 degrees with upper back squeezed hard.",
    "cue": [
      "Take a staggered stance, hinge torso to 45 degrees, and rest your non-working forearm on your front thigh.",
      "Hold the dumbbell with an overhand (pronated) grip hanging straight beneath your shoulder.",
      "Drive your elbow outward and upward at a 60-degree angle from your torso.",
      "Lower slowly until your shoulder blade stretches forward at the bottom."
    ],
    "trap": "The 'Wrist Curl' Trap: Curling the wrist inward instead of driving through the elbow.",
    "science": "Pronated wide-elbow angle shifts emphasis to upper lats, teres major, and rhomboids.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_prone_trap_3_y_raise",
    "name": "Dumbbell Prone Trap-3 / Y-Raise",
    "category": "Upper Pull",
    "equipment": "Dumbbell",
    "slug": "Incline_Dumbbell_Flyes",
    "primaryMovers": [
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "side_delts"
    ],
    "quickCue": "Lead with thumbs pointing up in a narrow Y shape\u2014use very light weight (5\u201315 lb).",
    "topCue": "Chest supported on 30-degree incline bench, light dumbbells hanging down with thumbs up.",
    "bottomCue": "Arms raised in a 30-degree Y above head level with lower traps depressed.",
    "cue": [
      "Lie chest-down on a 30-degree incline bench holding light dumbbells with thumbs pointing up.",
      "Slide shoulder blades down away from your ears before lifting your arms.",
      "Raise straight arms in a Y-shape until biceps align alongside your ears.",
      "Lower slowly for 3 seconds while keeping upper traps relaxed."
    ],
    "trap": "The 'Heavy Ego Weight' Trap: Using dumbbells too heavy forces upper-trap shrugging and neck tension.",
    "science": "Strengthens lower trapezius fibers crucial for upward scapular rotation and overhead shoulder health.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_seated_overhead_press",
    "name": "Dumbbell Seated Overhead Press",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Shoulder_Press",
    "primaryMovers": [
      "front_delts",
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Keep elbows slightly in front of your torso (scapular plane)\u2014never flared flat.",
    "topCue": "Seated upright on bench, dumbbells at ear level, elbows angled 30 degrees forward.",
    "bottomCue": "Dumbbells pressed overhead to full lockout with biceps framing ears and ribs tucked down.",
    "cue": [
      "Sit upright against a vertical bench with feet planted flat and core braced.",
      "Hold dumbbells at ear height with elbows angled 30 degrees forward in the scapular plane.",
      "Press dumbbells smoothly overhead until arms are straight without clanking bells together.",
      "Lower under control back to ear height while keeping lower back neutral against the pad."
    ],
    "trap": "The 'Low-Back Rib Flare' Trap: Arching the lumbar spine off the bench turns an overhead press into an incline press.",
    "science": "Pressing in the 30-degree scapular plane centers the humeral head in the glenoid socket.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_standing_lateral_raise",
    "name": "Dumbbell Standing Lateral Raise",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Side_Lateral_Raise",
    "primaryMovers": [
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "front_delts"
    ],
    "quickCue": "Push dumbbells outward toward the side walls\u2014not upward\u2014with soft elbows.",
    "topCue": "Standing tall with slight 10-degree torso lean, dumbbells beside hips, elbows softly bent.",
    "bottomCue": "Arms raised in the scapular plane to shoulder height with knuckles level with elbows.",
    "cue": [
      "Stand tall with a slight 10-degree forward hip hinge and hold dumbbells beside your hips.",
      "Keep a slight bend in your elbows and push the weights out toward the walls rather than straight up.",
      "Stop when upper arms reach parallel to the floor in a slight 20-degree forward Y-angle.",
      "Lower for 3 full seconds without letting weights rest against your thighs."
    ],
    "trap": "The 'Trap Shrug & Swing' Trap: Shrugging shoulders upward and swinging hips steals lateral delt stimulus.",
    "science": "Scapular-plane abduction isolates the lateral deltoid while preventing subacromial impingement.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_arnold_press",
    "name": "Dumbbell Arnold Press",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Arnold_Dumbbell_Press",
    "primaryMovers": [
      "front_delts",
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Rotate palms smoothly from facing you at the chin to facing forward at lockout.",
    "topCue": "Seated upright, dumbbells held in front of chin with palms facing your chest.",
    "bottomCue": "Arms extended overhead with palms facing forward and shoulders packed down.",
    "cue": [
      "Sit upright holding dumbbells in front of your upper chest with palms facing toward you.",
      "As you press upward, smoothly open your elbows and rotate palms to face forward.",
      "Finish at full overhead lockout with biceps beside ears.",
      "Reverse the rotation smoothly as you lower bells back in front of your chin."
    ],
    "trap": "The 'Jerky Twist' Trap: Snapping the wrists prematurely before elbows clear torso height.",
    "science": "Combines anterior deltoid flexion with external rotation to hit all three deltoid heads through a long arc.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_lean_away_lateral_raise",
    "name": "Dumbbell Lean-Away Lateral Raise",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Side_Lateral_Raise",
    "primaryMovers": [
      "side_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Anchor your free hand on a sturdy rack/bench and lean out 15 degrees to load the bottom stretch.",
    "topCue": "One hand gripping upright/bench, torso angled 15 degrees sideways, working dumbbell at hip.",
    "bottomCue": "Working arm raised parallel to the floor with constant tension even at the bottom hang.",
    "cue": [
      "Grip a sturdy rack or incline bench frame with your left hand and lean torso 15 degrees to the right.",
      "Hold a dumbbell in your right hand hanging straight down under gravity.",
      "Raise the dumbbell outward to shoulder height with a soft elbow bend.",
      "Lower slowly back to vertical without swinging."
    ],
    "trap": "The 'Torso Counter-Swing' Trap: Pulling with the anchor arm to bounce the weight upward.",
    "science": "Changing torso angle shifts the resistance curve so the side delt is loaded even at the bottom.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_seated_bent_over_lateral_raise",
    "name": "Dumbbell Seated Bent-Over Lateral Raise",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Seated_Bent-Over_Rear_Delt_Raise",
    "primaryMovers": [
      "rear_delts"
    ],
    "secondaryMovers": [
      "upper_back"
    ],
    "quickCue": "Keep palms facing behind you and sweep pinky-side out to isolate posterior delts.",
    "topCue": "Seated forward on bench with chest on knees, dumbbells behind calves, palms facing back.",
    "bottomCue": "Arms raised out to sides at shoulder height with elbows softly bent.",
    "cue": [
      "Sit on the edge of a bench and fold torso forward over your thighs.",
      "Hold light dumbbells behind your calves with palms facing backward.",
      "Sweep arms wide out to shoulder level while keeping shoulder blades depressed.",
      "Lower slowly for 3 seconds under full control."
    ],
    "trap": "The 'Rowing the Raise' Trap: Bending elbows past 30 degrees turns a rear-delt fly into a row.",
    "science": "Seated support removes lower-back sway to target posterior deltoids cleanly.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_front_raise_neutral_grip",
    "name": "Dumbbell Front Raise (Neutral Grip)",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Front_Dumbbell_Raise",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "side_delts",
      "core"
    ],
    "quickCue": "Raise thumbs-up to eye level with zero torso lean\u2014lower for 3 seconds.",
    "topCue": "Standing tall with dumbbells in front of thighs, thumbs pointing forward (neutral grip).",
    "bottomCue": "Arms extended forward at eye level with shoulders packed down and ribs braced.",
    "cue": [
      "Stand tall with glutes and abs engaged, holding dumbbells with thumbs pointing forward.",
      "Keep elbows slightly unlocked and raise weights smoothly to eye level.",
      "Pause briefly at the top without shrugging your traps.",
      "Lower slowly for 3 seconds back to thigh level."
    ],
    "trap": "The 'Hip-Thrust Heave' Trap: Leaning backward to swing heavy dumbbells above eye level.",
    "science": "Neutral thumb-up alignment reduces biceps tendon impingement while isolating the anterior deltoid.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_upright_row_wide_path",
    "name": "Dumbbell Upright Row (Wide-Path)",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_One-Arm_Upright_Row",
    "primaryMovers": [
      "side_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "front_delts",
      "rear_delts"
    ],
    "quickCue": "Keep hands wider than shoulders and stop when elbows reach shoulder height.",
    "topCue": "Standing tall, dumbbells resting in front of thighs spaced shoulder-width apart.",
    "bottomCue": "Elbows driven up and out to shoulder level with dumbbells hanging below elbows.",
    "cue": [
      "Stand tall holding dumbbells in front of thighs with palms facing your body.",
      "Lead with your elbows outward and upward, keeping dumbbells spaced wider than shoulder-width.",
      "Stop as soon as upper arms reach parallel to the floor\u2014never pull hands above elbows.",
      "Lower slowly back to the starting hang."
    ],
    "trap": "The 'High-Pull Impingement' Trap: Pulling hands higher than elbows forces internal rotation under load.",
    "science": "Wider dumbbell spacing allows natural external rotation while hammering side delts and upper traps.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_push_press",
    "name": "Dumbbell Push Press",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Shoulder_Press",
    "primaryMovers": [
      "front_delts",
      "side_delts",
      "quads"
    ],
    "secondaryMovers": [
      "glutes",
      "calves",
      "core"
    ],
    "quickCue": "Dip 4 inches with a vertical torso and punch bells overhead using leg drive.",
    "topCue": "Standing tall, dumbbells racked on shoulders, knees unlocked.",
    "bottomCue": "Hips and knees fully extended with dumbbells punched overhead and locked out.",
    "cue": [
      "Rack dumbbells on your shoulders with elbows forward and feet hip-width apart.",
      "Perform a quick, shallow 4-inch knee dip while keeping your torso completely upright.",
      "Drive explosively through your heels to launch the dumbbells overhead.",
      "Lower the bells smoothly back to your shoulders and absorb the weight with soft knees."
    ],
    "trap": "The 'Forward Dip' Trap: Leaning chest forward during the dip pushes the dumbbells out in front of your face.",
    "science": "Transfers lower-body power into upper-body pressing, allowing heavier overload on 50-lb dumbbells.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_lu_raise_full_arc_lateral",
    "name": "Dumbbell Lu Raise (Full-Arc Lateral)",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Side_Lateral_Raise",
    "primaryMovers": [
      "side_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "front_delts"
    ],
    "quickCue": "Use light weights (5\u201315 lb) and rotate thumbs up as you sweep all the way overhead.",
    "topCue": "Standing tall, light dumbbells at sides with palms facing thighs.",
    "bottomCue": "Arms raised smoothly past horizontal into a full overhead Y with thumbs pointing backward.",
    "cue": [
      "Hold light dumbbells at your sides with palms facing your thighs.",
      "Raise arms laterally to shoulder height, then rotate thumbs upward and continue smoothly overhead.",
      "Finish with arms straight overhead in a narrow Y without shrugging traps.",
      "Lower along the exact same wide arc for 3\u20134 seconds."
    ],
    "trap": "The 'Heavy Shortcut' Trap: Using heavy dumbbells forces bent elbows and jerky momentum.",
    "science": "Trains full scapular upward rotation alongside lateral deltoid endurance.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_farmers_carry",
    "name": "Dumbbell Farmer's Carry",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Farmers_Walk",
    "primaryMovers": [
      "upper_back",
      "core"
    ],
    "secondaryMovers": [
      "glutes",
      "abductors",
      "calves"
    ],
    "quickCue": "Walk tall with proud chest and crush the handles\u2014never let bells bang against thighs.",
    "topCue": "Standing tall with heavy dumbbells at sides, shoulders packed down and back.",
    "bottomCue": "Brisk controlled stride with level shoulders, braced ribs, and tight grip.",
    "cue": [
      "Deadlift your heaviest dumbbells with a flat back and stand completely upright.",
      "Pull shoulder blades down into your back pockets and brace your midsection.",
      "Walk briskly in a straight line with short, controlled steps for 30\u201345 seconds.",
      "Set weights down using a clean hip hinge at the end of the carry."
    ],
    "trap": "The 'Slumped Shoulder' Trap: Letting heavy dumbbells pull shoulders forward rounds the thoracic spine.",
    "science": "Builds grip endurance, upper-trap stability, and dynamic core bracing under real-world gait.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_shrug_2_second_pause",
    "name": "Dumbbell Shrug (2-Second Pause)",
    "category": "Shoulders",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Shrug",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Elevate shoulders straight toward ears\u2014do not roll them in circles.",
    "topCue": "Standing tall with slight 5-degree torso lean, dumbbells hanging at sides.",
    "bottomCue": "Shoulders elevated straight up toward ears and held for 2 full seconds.",
    "cue": [
      "Stand tall holding heavy dumbbells at your sides with arms completely straight.",
      "Shrug shoulders straight upward toward your ears without bending your elbows.",
      "Hold the peak contraction for 2 full seconds.",
      "Lower shoulders slowly to a full downward stretch before the next rep."
    ],
    "trap": "The 'Shoulder Roll' Trap: Rolling shoulders forward and backward adds shear without extra trap tension.",
    "science": "Straight-line elevation with a 2-second pause maximizes upper-trapezius fiber recruitment.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_standing_calf_raise_single_or_double",
    "name": "Dumbbell Standing Calf Raise (Single or Double)",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Standing_Dumbbell_Calf_Raise",
    "primaryMovers": [
      "calves"
    ],
    "secondaryMovers": [],
    "quickCue": "Pause 2 seconds at the bottom stretch\u2014never bounce off your Achilles tendon.",
    "topCue": "Balls of feet on a 2\u20133 inch step/plate, heels dropped below step level, dumbbells at sides.",
    "bottomCue": "Full plantarflexion high on the big-toe knuckle with knees straight.",
    "cue": [
      "Stand with the balls of your feet on a sturdy step or weight plate, holding dumbbells at your sides.",
      "Lower your heels slowly into a deep calf stretch and pause for 2 full seconds to kill Achilles rebound.",
      "Drive forcefully onto the balls of your feet, pressing through your big-toe knuckle.",
      "Hold peak calf squeeze for 1 second at the top before lowering slowly."
    ],
    "trap": "The 'Achilles Bounce' Trap: Bouncing rapidly at the bottom relies on elastic tendon recoil instead of muscle.",
    "science": "Dead-stop pauses force gastrocnemius muscle fibers to generate force from a stretched position.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_seated_calf_raise",
    "name": "Dumbbell Seated Calf Raise",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Seated_Dumbbell_Calf_Raise",
    "primaryMovers": [
      "calves"
    ],
    "secondaryMovers": [],
    "quickCue": "Keep knees bent 90 degrees with heavy dumbbells stacked directly over your knees.",
    "topCue": "Seated on bench edge, balls of feet on step/block, heavy dumbbells resting vertically on knees.",
    "bottomCue": "Heels driven high onto balls of feet with a 2-second bottom stretch pause.",
    "cue": [
      "Sit tall on a bench with the balls of your feet elevated on a block or weight plate.",
      "Rest heavy dumbbells vertically on top of your thighs just behind your kneecaps.",
      "Lower heels into a deep stretch for 2 seconds.",
      "Drive through the balls of your feet as high as possible and squeeze for 1 second."
    ],
    "trap": "The 'Half-Range Pulse' Trap: Cutting the bottom stretch short skips soleus hypertrophy.",
    "science": "Bent-knee plantarflexion isolates the soleus, which absorbs up to 6x bodyweight during running.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_tibialis_raise_heel_elevated_loaded",
    "name": "Dumbbell Tibialis Raise (Heel-Elevated / Loaded)",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Ankle_Circles",
    "primaryMovers": [
      "tibialis"
    ],
    "secondaryMovers": [
      "calves"
    ],
    "quickCue": "Pull toes straight toward your shins\u2014keep knees locked straight.",
    "topCue": "Back leaning against wall, heels 18 inches forward (or light dumbbell pinched between feet on bench).",
    "bottomCue": "Toes pulled as high toward shins as possible with a 1-second isometric hold.",
    "cue": [
      "Lean upper back against a wall with heels planted 18\u201324 inches in front of the baseboard.",
      "Keep knees completely straight and pull the tops of your feet toward your shins.",
      "Hold peak dorsiflexion for 1 second until front shins burn.",
      "Lower toes slowly to just above the floor without resting between reps."
    ],
    "trap": "The 'Knee-Bend Assist' Trap: Bending the knees unloads the tibialis anterior.",
    "science": "Strengthening the tibialis anterior directly buffers tibial deceleration forces to prevent shin splints.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_copenhagen_side_plank_hold_press",
    "name": "Dumbbell Copenhagen Side-Plank Hold / Press",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Side_Bridge",
    "primaryMovers": [
      "adductors",
      "core"
    ],
    "secondaryMovers": [
      "abductors"
    ],
    "quickCue": "Press top inner knee or ankle firmly into the bench and lift hips into a straight line.",
    "topCue": "Side-lying with elbow under shoulder and top inner knee/ankle resting on bench.",
    "bottomCue": "Hips lifted off floor in a straight line with bottom leg hovering underneath.",
    "cue": [
      "Lie on your side facing a bench with your bottom forearm planted directly under your shoulder.",
      "Place your top inner knee (short lever) or inner ankle (long lever) onto the bench pad.",
      "Brace your core and drive your top leg into the bench to lift hips off the floor.",
      "Hold steady for 20\u201330 seconds per side while keeping pelvis stacked."
    ],
    "trap": "The 'Hip-Sag Collapse' Trap: Letting the bottom hip droop toward the floor unloads the adductor.",
    "science": "Clinically proven to reduce groin strain incidence by strengthening isometric hip adduction.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_side_lying_hip_abduction_loaded",
    "name": "Dumbbell Side-Lying Hip Abduction (Loaded)",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Thigh_Abductor",
    "primaryMovers": [
      "abductors"
    ],
    "secondaryMovers": [
      "glutes",
      "core"
    ],
    "quickCue": "Keep your top leg 5 degrees behind your torso and lead upward with your heel.",
    "topCue": "Side-lying with hips stacked vertically, light dumbbell resting on outer thigh.",
    "bottomCue": "Top leg lifted 35\u201340 degrees with toes pointing slightly downward and pelvis motionless.",
    "cue": [
      "Lie on your side with bottom knee slightly bent for balance and top leg straight.",
      "Hold a light dumbbell against the outside of your top thigh just above the knee.",
      "Angle your top leg 5 degrees behind your torso and turn toes slightly toward the floor.",
      "Lift the leg smoothly 35\u201340 degrees without rolling your pelvis backward."
    ],
    "trap": "The 'TFL Hip-Flexor Cheat' Trap: Letting the top leg drift forward or toes turn up shifts work off glute medius.",
    "science": "Posteriorly angled abduction maximizes gluteus medius activation to prevent knee valgus during runs.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_weighted_bird_dog_glute_kickback",
    "name": "Dumbbell Weighted Bird-Dog / Glute Kickback",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Glute_Kickback",
    "primaryMovers": [
      "glutes",
      "core"
    ],
    "secondaryMovers": [
      "hamstrings",
      "upper_back"
    ],
    "quickCue": "Keep low back completely flat like balancing a cup of water on your sacrum.",
    "topCue": "Quadruped tabletop on hands and knees with a light dumbbell tucked behind working knee.",
    "bottomCue": "Working heel driven straight up toward ceiling until thigh is parallel to floor.",
    "cue": [
      "Set up on hands and knees with wrists under shoulders and a light dumbbell tucked behind one knee.",
      "Brace your abs so your lower back stays completely flat throughout the set.",
      "Drive your heel straight up toward the ceiling while squeezing the dumbbell behind your knee.",
      "Lower the knee to hover above the floor without letting your pelvis twist."
    ],
    "trap": "The 'Low-Back Dip' Trap: Arching the lumbar spine at the top fakes extra hip extension.",
    "science": "Trains isolated hip extension without lumbar hyperextension.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_monster_walk_lateral_squat_step",
    "name": "Dumbbell Monster Walk / Lateral Squat Step",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "abductors",
      "glutes"
    ],
    "secondaryMovers": [
      "quads",
      "core"
    ],
    "quickCue": "Stay in a quarter-squat athletic stance and push off the trail hip\u2014never hop.",
    "topCue": "Quarter-squat stance holding dumbbells at sides, feet hip-width apart.",
    "bottomCue": "Wide controlled lateral step keeping torso level and knees pushed outward.",
    "cue": [
      "Drop into a quarter-squat athletic stance holding dumbbells at your sides.",
      "Take a wide step to the right while keeping your head level and hips low.",
      "Follow with your left foot to hip-width\u2014never let your feet touch together.",
      "Complete all steps in one direction before returning smoothly."
    ],
    "trap": "The 'Bobbing Head' Trap: Standing up between steps releases constant glute medius tension.",
    "science": "Sustained isometric abduction builds lateral hip endurance for single-leg stance control.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_single_leg_calf_raise_wall_assisted",
    "name": "Dumbbell Single-Leg Calf Raise (Wall-Assisted)",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Standing_Dumbbell_Calf_Raise",
    "primaryMovers": [
      "calves"
    ],
    "secondaryMovers": [
      "abductors"
    ],
    "quickCue": "One hand on wall for balance, heavy dumbbell in opposite hand, full 2-second stretch.",
    "topCue": "Single ball of foot on step edge, free ankle hooked behind working calf.",
    "bottomCue": "Driven high onto the single big-toe knuckle with knee straight.",
    "cue": [
      "Stand on one foot on a step edge, holding a dumbbell in the same-side hand and bracing the other hand on a wall.",
      "Lower your single heel into a deep stretch and pause 2 full seconds.",
      "Press straight up onto the ball of your foot as high as possible.",
      "Lower slowly for 3 seconds and complete all reps before switching legs."
    ],
    "trap": "The 'Pinky-Toe Roll' Trap: Rolling outward onto the pinky toe unloads the medial gastrocnemius.",
    "science": "Unilateral calf loading corrects left-right plantarflexion asymmetries common in distance runners.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_weighted_march_psoas_raise",
    "name": "Dumbbell Weighted March / Psoas Raise",
    "category": "Calves & Hips",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Lunges",
    "primaryMovers": [
      "core",
      "quads"
    ],
    "secondaryMovers": [
      "abductors",
      "glutes"
    ],
    "quickCue": "Drive knee above hip crease with toes pulled up while standing tall on stance leg.",
    "topCue": "Standing tall holding dumbbells at sides, pelvis neutral and ribs stacked.",
    "bottomCue": "One knee driven above 90 degrees hip flexion with foot dorsiflexed and zero backward lean.",
    "cue": [
      "Stand tall holding dumbbells at your sides with glutes and abs engaged.",
      "Drive your right knee smoothly above hip height while pulling your right toes toward your shin.",
      "Hold the top position for 1 full second without leaning your torso backward.",
      "Lower with control and alternate legs."
    ],
    "trap": "The 'Backward Torso Lean' Trap: Leaning back compensates for weak hip flexors.",
    "science": "Strengthens iliacus and psoas major through active end-range flexion for running stride drive.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_russian_twist_feet_anchored",
    "name": "Dumbbell Russian Twist (Feet Anchored)",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Russian_Twist",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "quads"
    ],
    "quickCue": "Rotate your ribcage and shoulders\u2014do not just wave the dumbbell side to side with your arms.",
    "topCue": "Seated in a 45-degree V-sit with heels planted (or hovering), dumbbell held at sternum.",
    "bottomCue": "Ribcage rotated 45 degrees to one side with spine long and chest lifted.",
    "cue": [
      "Sit on the floor with knees bent, heels lightly planted, and torso leaned back 45 degrees with a flat spine.",
      "Hold a single dumbbell close to your chest with both hands.",
      "Rotate your entire ribcage smoothly to the right, bringing the bell beside your right hip.",
      "Rotate through center to the left side under full control."
    ],
    "trap": "The 'Arm-Wave Slouch' Trap: Rounding the upper back and moving only the hands stresses lumbar discs.",
    "science": "Trains rotational oblique strength while maintaining neutral spinal alignment.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_weighted_dead_bug",
    "name": "Dumbbell Weighted Dead Bug",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Dead_Bug",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "front_delts"
    ],
    "quickCue": "Glue your lower back flat to the floor\u2014stop lowering your leg the instant your back arches.",
    "topCue": "Lying supine, dumbbell pressed straight above chest, knees bent 90 degrees over hips.",
    "bottomCue": "One leg extended 2 inches off floor while dumbbell reaches slightly overhead and low back stays flat.",
    "cue": [
      "Lie on your back holding a single dumbbell straight above your chest with knees bent at 90 degrees.",
      "Exhale forcefully to press your lower back completely flat against the floor.",
      "Slowly extend your right leg toward the floor while reaching the dumbbell slightly behind your head.",
      "Return to center before switching legs without ever letting your lower back lift."
    ],
    "trap": "The 'Arching Back' Trap: Lowering the leg past pelvic control hyperextends the lumbar spine.",
    "science": "Anti-extension core bracing teaches deep transverse abdominis control under limb leverage.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_suitcase_carry",
    "name": "Dumbbell Suitcase Carry",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Side_Bend",
    "primaryMovers": [
      "core",
      "upper_back"
    ],
    "secondaryMovers": [
      "abductors",
      "glutes"
    ],
    "quickCue": "Walk completely upright as if carrying matching weights in both hands.",
    "topCue": "Single heavy dumbbell held at one side, opposite hand open, spine strictly vertical.",
    "bottomCue": "Controlled 30-second walk with zero lateral lean toward the weighted side.",
    "cue": [
      "Pick up a single heavy dumbbell in your right hand and stand completely upright.",
      "Engage your left obliques and glute medius so your torso stays 100% vertical.",
      "Walk forward in a straight line with smooth, measured steps for 30\u201340 seconds.",
      "Switch hands and repeat on the opposite side."
    ],
    "trap": "The 'Hip-Kick Lean' Trap: Leaning away or tilting toward the dumbbell defeats lateral core stabilization.",
    "science": "Unilateral carry creates massive anti-lateral-flexion torque across the obliques and quadratus lumborum.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_plank_pull_through",
    "name": "Dumbbell Plank Pull-Through",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Plank",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "chest",
      "front_delts",
      "lats"
    ],
    "quickCue": "Keep hips frozen like concrete while dragging the dumbbell slowly across the floor.",
    "topCue": "High plank with wide feet, dumbbell placed outside left hand.",
    "bottomCue": "Right hand reaches underneath torso to drag dumbbell cleanly to the right side without hip sway.",
    "cue": [
      "Set up in a high plank with hands under shoulders, feet wider than shoulder-width, and a dumbbell beside your left wrist.",
      "Brace your core and squeeze your glutes to lock your pelvis in place.",
      "Reach your right hand underneath your chest, grab the dumbbell, and drag it across to your right side.",
      "Return your right hand to the floor and repeat with the left hand."
    ],
    "trap": "The 'Pendulum Hip Swing' Trap: Hiking hips up or twisting side-to-side during the reach.",
    "science": "Combines single-arm shoulder stability with intense anti-rotation abdominal bracing.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_weighted_crunch_vertical_reach",
    "name": "Dumbbell Weighted Crunch (Vertical Reach)",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Weighted_Crunch",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [],
    "quickCue": "Curl your ribcage toward your pelvis and push the dumbbell straight toward the ceiling.",
    "topCue": "Lying supine with knees bent, dumbbell held over chest with straight arms.",
    "bottomCue": "Shoulder blades curled 3\u20134 inches off floor with dumbbell pressed vertically toward ceiling.",
    "cue": [
      "Lie on your back with knees bent, feet flat, and a dumbbell held over your chest with straight arms.",
      "Exhale and curl your ribcage smoothly toward your hip bones.",
      "Press the dumbbell straight upward toward the ceiling\u2014not forward toward your knees.",
      "Lower your shoulder blades slowly back to the floor under control."
    ],
    "trap": "The 'Momentum Sit-Up' Trap: Swinging the weight forward uses hip flexors instead of rectus abdominis.",
    "science": "Vertical load vector increases abdominal flexion torque at peak spinal curl.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_side_bend_controlled",
    "name": "Dumbbell Side Bend (Controlled)",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Side_Bend",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "upper_back"
    ],
    "quickCue": "Slide strictly sideways along a pane of glass\u2014zero forward or backward twisting.",
    "topCue": "Standing tall holding a single dumbbell at one side, opposite hand behind head.",
    "bottomCue": "Torso tilted 20 degrees toward the dumbbell, then pulled upright by opposite obliques.",
    "cue": [
      "Stand tall with feet hip-width apart holding one dumbbell at your right side.",
      "Brace your abs and tilt strictly sideways to the right without leaning forward.",
      "Contract your left obliques to pull your torso smoothly back to vertical.",
      "Complete all reps on one side before switching hands."
    ],
    "trap": "The 'Two-Dumbbell Cancel' Trap: Holding dumbbells in both hands cancels out the gravitational torque.",
    "science": "Single-side loading isolates lateral trunk flexion and oblique hypertrophy.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_hollow_body_press",
    "name": "Dumbbell Hollow-Body Press",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Dumbbell_Bench_Press",
    "primaryMovers": [
      "core",
      "chest"
    ],
    "secondaryMovers": [
      "front_delts"
    ],
    "quickCue": "Keep shoulder blades and heels hovering off the floor with low back glued down.",
    "topCue": "Hollow-body hold on floor, low back pressed flat, dumbbells held over chest.",
    "bottomCue": "Single-arm or alternating presses performed while maintaining a rock-solid hollow hold.",
    "cue": [
      "Lie on the floor, press your lower back flat, and lift shoulder blades and straight legs slightly off the ground.",
      "Hold dumbbells above your chest in a neutral grip.",
      "Press one dumbbell upward while keeping your lower back glued to the floor.",
      "Lower under control and alternate arms."
    ],
    "trap": "The 'Low-Back Pop' Trap: Letting the lumbar spine lift off the floor\u2014bend knees slightly to regress.",
    "science": "Integrates full-body anterior chain tension with upper-body pressing.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "dumbbell_sit_up_to_overhead_press",
    "name": "Dumbbell Sit-Up to Overhead Press",
    "category": "Core",
    "equipment": "Dumbbell",
    "slug": "Weighted_Sit-Up",
    "primaryMovers": [
      "core",
      "front_delts"
    ],
    "secondaryMovers": [
      "quads"
    ],
    "quickCue": "Roll up smoothly vertebra by vertebra and punch bells straight overhead at the top.",
    "topCue": "Lying supine with knees bent, dumbbells held at shoulders.",
    "bottomCue": "Seated upright at top of sit-up with dumbbells pressed straight overhead.",
    "cue": [
      "Lie on your back with knees bent, feet planted, and dumbbells held at your shoulders.",
      "Brace your core and sit up smoothly without jerking your neck.",
      "At the top upright position, press both dumbbells straight overhead.",
      "Lower bells to shoulders and take 3 seconds to roll back down to the floor."
    ],
    "trap": "The 'Heel-Lift Jerking' Trap: Whipping arms forward to yank torso off the floor.",
    "science": "Pairs dynamic trunk flexion with overhead scapular stability.",
    "weight": 25,
    "reps": 12
  },
  {
    "id": "bodyweight_push_up",
    "name": "Bodyweight Push-Up",
    "category": "Upper Push",
    "equipment": "Bodyweight",
    "slug": "Pushups",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep a straight plank from ears to heels and tuck elbows at a 45-degree arrow angle.",
    "topCue": "Hands slightly wider than shoulders, glutes and abs locked in a rigid plank.",
    "bottomCue": "Chest hovering 1 inch above floor with forearms vertical and elbows at 45 degrees.",
    "cue": [
      "Place hands slightly outside shoulder-width with fingers spread and screw palms into the floor.",
      "Squeeze glutes and brace abs so hips never sag or pike upward.",
      "Lower your chest toward the floor for 3 seconds with elbows angled 45 degrees from ribs.",
      "Push the floor away to full lockout while letting shoulder blades protract slightly at the top."
    ],
    "trap": "The 'Head-Bob & Hip-Sag' Trap: Dropping the hips or poking the chin forward to fake depth.",
    "science": "Allows natural scapular upward rotation and protraction, building serratus anterior and pec strength.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_incline_push_up_hands_on_bench",
    "name": "Bodyweight Incline Push-Up (Hands on Bench)",
    "category": "Upper Push",
    "equipment": "Bodyweight",
    "slug": "Incline_Push-Up",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Touch your lower chest to the bench edge while keeping glutes squeezed tight.",
    "topCue": "Hands gripping bench edge shoulder-width apart, body forming a straight diagonal line.",
    "bottomCue": "Sternum touching bench edge with elbows tucked 45 degrees and core locked.",
    "cue": [
      "Place hands slightly wider than shoulder-width on a sturdy bench and step feet back into a plank.",
      "Brace your core and squeeze your glutes so your body forms a straight line.",
      "Lower your chest smoothly to the bench edge with elbows tucked at 45 degrees.",
      "Press back to full arm extension."
    ],
    "trap": "The 'Elbow-Flare Drop' Trap: Flaring elbows wide toward the shoulders during the descent.",
    "science": "Reduces bodyweight load to ~60%, ideal for high-rep tempo sets or deload upper-push volume.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_decline_push_up_feet_on_bench",
    "name": "Bodyweight Decline Push-Up (Feet on Bench)",
    "category": "Upper Push",
    "equipment": "Bodyweight",
    "slug": "Decline_Push-Up",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "side_delts",
      "core"
    ],
    "quickCue": "Keep ribs tucked down\u2014do not let your lower back sag as feet are elevated.",
    "topCue": "Toes resting on bench, hands on floor slightly wider than shoulders, rigid plank.",
    "bottomCue": "Nose and upper chest hovering 1 inch off floor with elbows at 45 degrees.",
    "cue": [
      "Place toes on a bench and walk hands out to a strong plank position.",
      "Tuck your pelvis slightly under and brace abs to prevent lower-back sagging.",
      "Lower upper chest toward the floor between your hands with elbows angled 45 degrees.",
      "Press forcefully back to lockout."
    ],
    "trap": "The 'Lumbar Hammock' Trap: Letting the lower back arch downward under elevated leg load.",
    "science": "Elevating the feet increases load to ~75% of bodyweight and shifts emphasis to upper pecs and front delts.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_diamond_push_up",
    "name": "Bodyweight Diamond Push-Up",
    "category": "Upper Push",
    "equipment": "Bodyweight",
    "slug": "Close-Grip_Push-Up",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep elbows tracking backward along your ribs\u2014not flaring wide.",
    "topCue": "Hands close together under sternum with thumbs and index fingers forming a triangle.",
    "bottomCue": "Sternum touching hands with elbows tucked close to sides and body rigid.",
    "cue": [
      "Set hands close together beneath your sternum with thumbs and index fingers angled toward each other.",
      "Lock your plank position from head to heels.",
      "Lower your chest to your hands while keeping elbows tucked close to your torso.",
      "Press back to full triceps lockout."
    ],
    "trap": "The 'Wrist-Pinch Flare' Trap: Turning hands inward too sharply while flaring elbows out.",
    "science": "Maximizes medial triceps and inner pectoral activation using pure bodyweight.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_pike_push_up",
    "name": "Bodyweight Pike Push-Up",
    "category": "Shoulders",
    "equipment": "Bodyweight",
    "slug": "Pike_Push-Up",
    "primaryMovers": [
      "front_delts",
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Shift your head forward in front of your hands at the bottom\u2014make a tripod, not a straight line.",
    "topCue": "Inverted V pike position with hips high, hands shoulder-width apart.",
    "bottomCue": "Crown of head hovering 1 inch ahead of hands with elbows tucked at 45 degrees.",
    "cue": [
      "Start in a downward-dog pike position with hips high and hands shoulder-width apart.",
      "Bend elbows and shift your head forward so your crown aims 6 inches ahead of your fingertips.",
      "Lower smoothly until head hovers just above the floor.",
      "Press back along the same diagonal path to push head through your arms at the top."
    ],
    "trap": "The 'Forehead-Between-Hands' Trap: Dropping head straight between hands turns a shoulder press into a push-up.",
    "science": "Replicates vertical overhead pressing mechanics using bodyweight leverage.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_bench_dip_strict_scapular_set",
    "name": "Bodyweight Bench Dip (Strict Scapular Set)",
    "category": "Upper Push",
    "equipment": "Bodyweight",
    "slug": "Bench_Dips",
    "primaryMovers": [
      "front_delts",
      "chest"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pack shoulders down away from ears and stop when upper arms reach parallel to floor.",
    "topCue": "Hands gripping bench edge beside hips, chest proud, shoulders depressed away from ears.",
    "bottomCue": "Elbows bent to 90 degrees with torso grazing the bench edge and shoulders packed down.",
    "cue": [
      "Sit on a bench, grip the edge beside your hips, and slide hips just forward of the pad.",
      "Depress your shoulder blades downward so your chest stays proud and shoulders never roll forward.",
      "Lower hips straight down along the bench edge until elbows reach 90 degrees.",
      "Press through palms to full triceps lockout."
    ],
    "trap": "The 'Deep Shoulder-Roll' Trap: Dropping past 90 degrees lets humeral heads glide forward, stressing the capsule.",
    "science": "Controlled 90-degree bench dips deliver high triceps tension when shoulders stay depressed.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_inverted_row_under_sturdy_bar_table",
    "name": "Bodyweight Inverted Row (Under Sturdy Bar/Table)",
    "category": "Upper Pull",
    "equipment": "Bodyweight",
    "slug": "Inverted_Row",
    "primaryMovers": [
      "upper_back",
      "lats",
      "rear_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pull your chest to the bar while keeping hips and shoulders rising as one rigid board.",
    "topCue": "Body straight under bar/support with overhand grip slightly wider than shoulders.",
    "bottomCue": "Chest touching bar with shoulder blades squeezed together and glutes locked.",
    "cue": [
      "Set up beneath a sturdy horizontal support with hands slightly wider than shoulder-width.",
      "Brace your core and squeeze your glutes so your body forms a straight line.",
      "Pull your chest up to meet the support while driving elbows back.",
      "Lower for 3 seconds to full arm extension."
    ],
    "trap": "The 'Hip-Thrust Cheat' Trap: Kipping hips upward while leaving the chest behind.",
    "science": "Horizontal bodyweight pulling balances push-up volume with high scapular retraction demand.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_prone_cobra_superman_hold",
    "name": "Bodyweight Prone Cobra / Superman Hold",
    "category": "Upper Pull",
    "equipment": "Bodyweight",
    "slug": "Superman",
    "primaryMovers": [
      "upper_back",
      "rear_delts",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings"
    ],
    "quickCue": "Point thumbs toward the ceiling and pull shoulder blades down into your back pockets.",
    "topCue": "Lying face-down on mat with arms at sides, palms facing floor, forehead hovering.",
    "bottomCue": "Chest and thighs lifted 2 inches off floor with thumbs rotated outward and upper back squeezed.",
    "cue": [
      "Lie face-down on a mat with legs straight and arms resting at your sides.",
      "Lift your chest slightly off the floor, externally rotate arms so thumbs point upward, and squeeze shoulder blades.",
      "Engage glutes to lift thighs slightly while keeping neck long and eyes looking at the mat.",
      "Hold peak isometric contraction for 2\u20133 seconds per rep."
    ],
    "trap": "The 'Neck-Hyperextension' Trap: Looking straight ahead at the wall compresses cervical vertebrae.",
    "science": "Strengthens thoracic extensors, rear delts, and lower traps to counteract desk posture.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_prone_y_t_w_raises",
    "name": "Bodyweight Prone Y-T-W Raises",
    "category": "Upper Pull",
    "equipment": "Bodyweight",
    "slug": "Lying_Rear_Delt_Raise",
    "primaryMovers": [
      "rear_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "side_delts"
    ],
    "quickCue": "Lift with thumbs up on Y and W, palms down on T\u2014keep forehead resting on a folded towel.",
    "topCue": "Lying prone on floor, arms extended overhead in a Y position.",
    "bottomCue": "Sequential 2-second holds in Y, T, and W shapes with scapulae depressed.",
    "cue": [
      "Lie face-down with forehead resting on a folded towel so your neck stays completely relaxed.",
      "Raise straight arms in a Y-shape with thumbs up for 2 seconds, then lower.",
      "Raise arms straight out to sides in a T-shape with palms down for 2 seconds, then lower.",
      "Pull elbows into a W-shape squeezing shoulder blades together for 2 seconds."
    ],
    "trap": "The 'Upper-Trap Shrug' Trap: Hiking shoulders toward ears during the Y phase.",
    "science": "Targets lower traps, middle traps, and rear delts through all three scapular stabilization angles.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_scapular_push_up",
    "name": "Bodyweight Scapular Push-Up",
    "category": "Upper Pull",
    "equipment": "Bodyweight",
    "slug": "Pushups",
    "primaryMovers": [
      "upper_back",
      "chest"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep elbows locked straight\u2014move strictly by pinching and spreading your shoulder blades.",
    "topCue": "High plank with arms locked straight and shoulders stacked over wrists.",
    "bottomCue": "Chest sunk between straight arms (retraction), then pushed high into a dome (protraction).",
    "cue": [
      "Assume a strong high plank with elbows completely locked straight.",
      "Without bending your elbows, let your chest sink downward as shoulder blades pinch together.",
      "Push the floor away forcefully to spread your shoulder blades wide across your ribcage.",
      "Move slowly for 12\u201315 controlled reps."
    ],
    "trap": "The 'Bending-Elbows' Trap: Bending the elbows turns an isolated scapular drill into a quarter push-up.",
    "science": "Directly activates the serratus anterior to stabilize the scapula against the ribcage.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_air_squat_tempo_3_2_1",
    "name": "Bodyweight Air Squat (Tempo 3-2-1)",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Bodyweight_Squat",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "adductors",
      "core"
    ],
    "quickCue": "Take 3 seconds down, pause 2 full seconds in the bottom hole, and stand explosively.",
    "topCue": "Feet shoulder-width apart, toes out 15 degrees, arms extended forward for counterbalance.",
    "bottomCue": "Hip crease below knee level with upright chest, heels planted, and 2-second dead-stop pause.",
    "cue": [
      "Stand with feet shoulder-width apart and toes angled 15 degrees outward.",
      "Take a full 3 seconds to sit straight down between your hips while reaching arms forward.",
      "Hold a strict 2-second pause at the bottom without relaxing into your joints.",
      "Drive through mid-foot to stand tall and squeeze glutes at the top."
    ],
    "trap": "The 'Butt-Wink Bounce' Trap: Dropping fast into the bottom and bouncing off ligaments.",
    "science": "3-2-1 tempo creates high metabolic and muscular tension with zero external weight.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_bulgarian_split_squat",
    "name": "Bodyweight Bulgarian Split Squat",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Split_Squat_With_Dumbbells",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Keep 85% of weight on the front foot and control a 3-second descent.",
    "topCue": "Rear laces resting softly on bench, front foot planted 24\u201330 inches ahead.",
    "bottomCue": "Front thigh parallel to floor with vertical shin and upright torso.",
    "cue": [
      "Place the top of one foot on a bench behind you and hop your front foot forward.",
      "Lower hips straight down for 3 seconds until your front thigh is parallel to the floor.",
      "Keep your front knee aligned over your middle toes without caving inward.",
      "Drive through your front heel to return to standing."
    ],
    "trap": "The 'Front-Knee Cave' Trap: Letting the front knee collapse inward during ascent.",
    "science": "Unilateral bodyweight loading challenges hip stability and quad endurance.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_reverse_lunge",
    "name": "Bodyweight Reverse Lunge",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Bodyweight_Walking_Lunge",
    "primaryMovers": [
      "glutes",
      "quads"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Step back softly and pull yourself up exclusively with the front heel.",
    "topCue": "Feet hip-width apart, hands on hips or at sides, torso tall.",
    "bottomCue": "Both knees bent 90 degrees with front shin vertical and rear knee hovering above floor.",
    "cue": [
      "Stand tall with feet hip-width apart and step one foot backward onto the ball of the foot.",
      "Lower your back knee smoothly until both knees form 90-degree angles.",
      "Keep your front shin vertical and torso hinged slightly forward.",
      "Drive through your front heel to stand tall."
    ],
    "trap": "The 'Narrow Balance-Beam' Trap: Stepping directly behind the front heel causes lateral wobble.",
    "science": "Joint-friendly unilateral movement ideal for active recovery or high-rep metabolic finishers.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_single_leg_glute_bridge",
    "name": "Bodyweight Single-Leg Glute Bridge",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Single_Leg_Glute_Bridge",
    "primaryMovers": [
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "core"
    ],
    "quickCue": "Keep both belt-buckle points completely level\u2014do not let the non-working hip drop.",
    "topCue": "Lying supine, working heel planted flat, opposite knee hugged or extended straight.",
    "bottomCue": "Hips fully extended in line with torso and thigh with level pelvis.",
    "cue": [
      "Lie on your back with your right foot planted flat and your left leg extended straight in line with your right thigh.",
      "Brace your core and press your low back flat before lifting.",
      "Drive through your right heel to raise hips until torso and thigh form a straight line.",
      "Pause 2 seconds at the top with a level pelvis before lowering slowly."
    ],
    "trap": "The 'Pelvic Tilt' Trap: Letting the unsupported side of the pelvis sag downward.",
    "science": "Doubles hip extension load over bilateral bridges while training pelvic anti-rotation.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_sliding_towel_hamstring_curl",
    "name": "Bodyweight Sliding / Towel Hamstring Curl",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Floor_Glute-Ham_Raise",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "calves",
      "core"
    ],
    "quickCue": "Keep your hips lifted high off the floor the entire time your heels slide out and back.",
    "topCue": "Lying supine on smooth floor with heels on a towel/sliders and hips bridged up.",
    "bottomCue": "Knees pulled back to 90 degrees with hips elevated high and hamstrings contracted hard.",
    "cue": [
      "Lie on your back with heels resting on a folded towel (or paper plates on carpet) and lift hips into a bridge.",
      "Slowly slide your heels outward for 3\u20134 seconds until legs are nearly straight while keeping hips off the floor.",
      "Dig your heels into the towel and curl your knees back to 90 degrees while driving hips upward.",
      "Lower hips briefly if needed, or keep constant tension across the set."
    ],
    "trap": "The 'Hip-Drop Slide' Trap: Dropping hips to the floor before curling heels back eliminates hamstring load.",
    "science": "Trains both hip extension and knee flexion simultaneously\u2014one of the strongest bodyweight hamstring builders.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_wall_sit_90_degree_isometric",
    "name": "Bodyweight Wall Sit (90-Degree Isometric)",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Wall_Squat",
    "primaryMovers": [
      "quads"
    ],
    "secondaryMovers": [
      "glutes",
      "core"
    ],
    "quickCue": "Press your entire back flat against the wall and keep hands off your thighs.",
    "topCue": "Back flat against wall, feet 24 inches forward hip-width apart.",
    "bottomCue": "Hips and knees bent at exact 90-degree angles with shins vertical.",
    "cue": [
      "Slide your back down a sturdy wall until your thighs are completely parallel to the floor.",
      "Adjust feet so your shins are vertical and knees sit directly over your ankles.",
      "Press lower back flat into the wall and keep your hands at your sides\u2014never on your knees.",
      "Hold steady for 30\u201360 seconds while breathing steadily."
    ],
    "trap": "The 'Hands-on-Thighs' Trap: Resting palms on quads offloads 20\u201330% of quad tension.",
    "science": "Sustained isometric quad loading builds patellar tendon resilience and muscular endurance.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_step_up_high_bench",
    "name": "Bodyweight Step-Up (High Bench)",
    "category": "Lower",
    "equipment": "Bodyweight",
    "slug": "Step_Ups",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "hamstrings",
      "abductors"
    ],
    "quickCue": "Pull your rear toes upward so you cannot bounce off the floor foot.",
    "topCue": "Working foot planted flat on bench, trail toes dorsiflexed on floor.",
    "bottomCue": "Standing tall on bench with working hip and knee fully extended.",
    "cue": [
      "Place one foot flat on a sturdy bench and pull the toes of your floor foot up toward your shin.",
      "Lean slightly forward and drive through the bench heel to stand tall.",
      "Take 3 full seconds to lower your trail heel softly back to the floor.",
      "Complete all reps on one leg before switching."
    ],
    "trap": "The 'Floor-Bounce' Trap: Springing off the bottom calf steals work from the lead glute.",
    "science": "High-bench unilateral stepping builds deep hip flexion strength with zero axial spine load.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_side_lying_hip_abduction",
    "name": "Bodyweight Side-Lying Hip Abduction",
    "category": "Calves & Hips",
    "equipment": "Bodyweight",
    "slug": "Thigh_Abductor",
    "primaryMovers": [
      "abductors"
    ],
    "secondaryMovers": [
      "glutes",
      "core"
    ],
    "quickCue": "Keep your top leg 5 degrees behind your torso and lead upward with your heel.",
    "topCue": "Side-lying with hips stacked vertically and bottom knee slightly bent.",
    "bottomCue": "Top leg lifted 35\u201340 degrees with toes angled slightly toward the floor.",
    "cue": [
      "Lie on your side with hips stacked straight over one another and bottom knee bent for stability.",
      "Extend your top leg straight, angle it 5 degrees behind your torso, and turn toes slightly down.",
      "Raise your top leg 35\u201340 degrees using your side glute without rolling your hips backward.",
      "Lower slowly for 3 seconds and repeat."
    ],
    "trap": "The 'Pelvic Roll-Back' Trap: Rolling torso backward recruits the hip flexor instead of glute medius.",
    "science": "Isolates gluteus medius and minimus to stabilize the knee and pelvis during walking and running.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_standing_single_leg_calf_raise",
    "name": "Bodyweight Standing Single-Leg Calf Raise",
    "category": "Calves & Hips",
    "equipment": "Bodyweight",
    "slug": "Standing_Calf_Raises",
    "primaryMovers": [
      "calves"
    ],
    "secondaryMovers": [],
    "quickCue": "Pause 2 full seconds in the deep heel drop\u2014zero bouncing.",
    "topCue": "Ball of one foot on step edge, hand lightly on wall for balance.",
    "bottomCue": "Driven high onto the big-toe knuckle with knee straight.",
    "cue": [
      "Stand on the ball of one foot on a step edge with one hand touching a wall for balance.",
      "Lower your heel slowly below step level and pause for 2 full seconds.",
      "Drive straight up onto the ball of your foot, pressing through your big-toe knuckle.",
      "Lower slowly for 3 seconds."
    ],
    "trap": "The 'Fast Bounce' Trap: Bouncing rapidly uses elastic Achilles recoil rather than muscle fibers.",
    "science": "Full-range unilateral calf raises build Achilles tendon stiffness and ankle stability.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_tibialis_wall_raise",
    "name": "Bodyweight Tibialis Wall Raise",
    "category": "Calves & Hips",
    "equipment": "Bodyweight",
    "slug": "Ankle_Circles",
    "primaryMovers": [
      "tibialis"
    ],
    "secondaryMovers": [
      "calves"
    ],
    "quickCue": "Keep knees locked straight and pull toes as high toward shins as possible.",
    "topCue": "Upper back flat against wall, heels planted 20 inches forward.",
    "bottomCue": "Toes lifted high off floor with 1-second isometric peak squeeze.",
    "cue": [
      "Lean your upper back and glutes against a wall with heels 18\u201324 inches in front.",
      "Keep knees completely straight and pull the balls of your feet high toward your shins.",
      "Hold the top squeeze for 1 second.",
      "Lower feet slowly without letting toes slap the floor."
    ],
    "trap": "The 'Knee-Bend' Trap: Unlocking the knees shortens the tibialis and reduces shin activation.",
    "science": "Essential prehab for preventing anterior shin splints on treadmill runs.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_copenhagen_side_plank",
    "name": "Bodyweight Copenhagen Side-Plank",
    "category": "Calves & Hips",
    "equipment": "Bodyweight",
    "slug": "Side_Bridge",
    "primaryMovers": [
      "adductors",
      "core"
    ],
    "secondaryMovers": [
      "abductors"
    ],
    "quickCue": "Drive top inner ankle or knee down into the bench to keep hips lifted straight.",
    "topCue": "Side-lying forearm plank with top inner leg supported on bench.",
    "bottomCue": "Hips lifted off floor in a straight line with bottom leg hovering underneath.",
    "cue": [
      "Lie on your side facing a bench with your bottom elbow stacked directly beneath your shoulder.",
      "Rest your top inner knee (beginner) or inner ankle (advanced) onto the bench.",
      "Lift hips off the floor into a straight line and hover your bottom leg underneath.",
      "Hold for 20\u201330 seconds per side."
    ],
    "trap": "The 'Hip-Dip' Trap: Allowing the pelvis to sag toward the ground.",
    "science": "Gold-standard bodyweight adductor strengthening exercise.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_plank_rkc_hardstyle",
    "name": "Bodyweight Plank (RKC Hardstyle)",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Plank",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "glutes",
      "chest",
      "front_delts"
    ],
    "quickCue": "Pull elbows toward toes and squeeze glutes at 100% tension for 20\u201330 seconds.",
    "topCue": "Forearms on floor, elbows under shoulders, feet hip-width apart.",
    "bottomCue": "Body rigid as steel with posterior pelvic tilt and maximal abdominal/glute tension.",
    "cue": [
      "Set forearms on the floor with elbows directly under shoulders and fists clenched.",
      "Step feet back, squeeze glutes hard, and tuck your tailbone slightly under.",
      "Isometrically pull your elbows toward your toes and toes toward your elbows without moving.",
      "Hold maximum tension for 20\u201330 seconds while breathing behind the brace."
    ],
    "trap": "The 'Passive Hang' Trap: Hanging out on hip flexors and lower back for 2 minutes with zero abdominal tension.",
    "science": "Hardstyle isometric co-contraction triples rectus abdominis and oblique activation compared to passive planks.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_side_plank",
    "name": "Bodyweight Side Plank",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Side_Bridge",
    "primaryMovers": [
      "core",
      "abductors"
    ],
    "secondaryMovers": [
      "upper_back"
    ],
    "quickCue": "Push the floor away with your bottom shoulder and stack hips straight vertically.",
    "topCue": "Side-lying with bottom elbow directly under shoulder and feet stacked or staggered.",
    "bottomCue": "Straight line from head through hips to heels with bottom obliques braced.",
    "cue": [
      "Lie on your side with your forearm flat and elbow directly beneath your shoulder.",
      "Stack your feet (or stagger top foot forward) and lift hips into a straight diagonal line.",
      "Keep your top hip stacked straight over your bottom hip without rotating forward.",
      "Hold for 25\u201340 seconds per side."
    ],
    "trap": "The 'Shoulder-Shrug Collapse' Trap: Letting the bottom ear sink toward the supporting shoulder.",
    "science": "Trains obliques and gluteus medius together with minimal lumbar disc compression.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_dead_bug",
    "name": "Bodyweight Dead Bug",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Dead_Bug",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [],
    "quickCue": "Exhale all air to glue your lower back to the floor before moving an inch.",
    "topCue": "Lying supine, arms straight above shoulders, hips and knees bent at 90 degrees.",
    "bottomCue": "Opposite arm and leg extended 2 inches off floor while lower back stays pinned down.",
    "cue": [
      "Lie on your back with arms pointed straight at the ceiling and knees bent 90 degrees over hips.",
      "Exhale fully to press your lower back flat against the floor.",
      "Slowly extend your right leg and left arm toward the floor without letting your back arch.",
      "Return to center and alternate sides under strict breath control."
    ],
    "trap": "The 'Rushed Flail' Trap: Moving arms and legs fast without breathing or maintaining pelvic tilt.",
    "science": "Builds deep transverse abdominis stability and contralateral limb coordination.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_bird_dog_3_second_hold",
    "name": "Bodyweight Bird-Dog (3-Second Hold)",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Bird_Dog",
    "primaryMovers": [
      "core",
      "glutes"
    ],
    "secondaryMovers": [
      "upper_back"
    ],
    "quickCue": "Reach heel straight back\u2014not high\u2014so your lower back never arches.",
    "topCue": "Quadruped tabletop with wrists under shoulders and knees under hips.",
    "bottomCue": "Opposite arm and leg extended horizontally in line with torso for 3 full seconds.",
    "cue": [
      "Set up on hands and knees with a flat neutral spine.",
      "Extend your right arm forward and push your left heel straight back until parallel to the floor.",
      "Hold for 3 full seconds without letting your hips shift sideways or low back dip.",
      "Return to tabletop and alternate sides."
    ],
    "trap": "The 'High-Kick Arch' Trap: Kicking the back leg above hip height hyperextends the lumbar spine.",
    "science": "McGill Big-3 foundational exercise for lumbar endurance and multifidus stabilization.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_hollow_body_hold",
    "name": "Bodyweight Hollow-Body Hold",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Hollow_Hold",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "quads"
    ],
    "quickCue": "Keep your lower back glued to the floor\u2014bend knees if your back starts to lift.",
    "topCue": "Lying supine with low back pressed flat into mat.",
    "bottomCue": "Shoulder blades and straight legs hovering off floor in a shallow banana curve.",
    "cue": [
      "Lie flat on your back and press your lower back firmly into the floor.",
      "Lift your head and shoulder blades 3 inches off the mat with arms alongside ears (or at sides).",
      "Extend straight legs 6\u201312 inches off the floor\u2014raise legs higher if lower back begins to arch.",
      "Hold steady for 20\u201335 seconds."
    ],
    "trap": "The 'Lumbar Gap' Trap: Letting a gap open under the lower back turns a hollow hold into a hip-flexor strain.",
    "science": "Develops full-length anterior chain stiffness essential for overhead pressing and running posture.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_bicycle_crunch_slow_3_second_tempo",
    "name": "Bodyweight Bicycle Crunch (Slow 3-Second Tempo)",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Air_Bike",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "quads"
    ],
    "quickCue": "Bring your armpit\u2014not your elbow\u2014across toward the opposite knee with a 2-second pause.",
    "topCue": "Lying supine, fingertips lightly behind ears, knees bent over hips.",
    "bottomCue": "Shoulder blade lifted and rotated toward opposite knee while extended leg hovers low.",
    "cue": [
      "Lie on your back with fingertips lightly behind your ears and knees bent at 90 degrees.",
      "Curl shoulder blades off the floor and rotate your right armpit toward your left knee while extending your right leg.",
      "Pause for 2 full seconds at peak rotation without pulling on your neck.",
      "Switch smoothly to the opposite side."
    ],
    "trap": "The 'Neck-Yank Sprint' Trap: Pulling the head forward with hands while pedaling legs frantically.",
    "science": "Slow tempo eliminates hip-flexor momentum and maximizes internal/external oblique activation.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_reverse_crunch",
    "name": "Bodyweight Reverse Crunch",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Reverse_Crunch",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [],
    "quickCue": "Curl your tailbone off the floor toward your ribs\u2014do not swing your legs.",
    "topCue": "Lying supine, hands anchored at sides, knees bent 90 degrees.",
    "bottomCue": "Pelvis curled upward off the mat with knees drawn toward chest under control.",
    "cue": [
      "Lie on your back with palms pressed into the floor at your sides and knees bent at 90 degrees.",
      "Exhale and curl your tailbone and lower back smoothly off the floor toward your ribcage.",
      "Lower your pelvis vertebra by vertebra until tailbone touches the mat\u2014do not drop legs down.",
      "Repeat for 12\u201315 controlled reps."
    ],
    "trap": "The 'Leg-Swing Kick' Trap: Throwing legs overhead with momentum instead of flexing the lower spine.",
    "science": "Targets lower rectus abdominis fibers through posterior pelvic tilt.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_mountain_climber_slow_anti_rotation",
    "name": "Bodyweight Mountain Climber (Slow Anti-Rotation)",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Mountain_Climbers",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "chest",
      "front_delts",
      "quads"
    ],
    "quickCue": "Keep shoulders stacked directly over wrists and bring knee to chest without bouncing hips.",
    "topCue": "High plank with hands under shoulders and rigid torso.",
    "bottomCue": "One knee pulled smoothly toward chest while hips stay completely level.",
    "cue": [
      "Assume a strong high plank with hands stacked directly beneath shoulders.",
      "Slowly drive your right knee toward your chest without letting your hips hike upward.",
      "Return the right foot to plank and repeat with the left knee at a controlled 2-second cadence.",
      "Keep weight evenly distributed across both palms."
    ],
    "trap": "The 'Butt-Pike Hop' Trap: Bouncing hips up and down turns a plank drill into sloppy cardio.",
    "science": "Trains hip flexion under anti-extension plank stability.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "bodyweight_glute_bridge_march",
    "name": "Bodyweight Glute Bridge March",
    "category": "Core",
    "equipment": "Bodyweight",
    "slug": "Barbell_Glute_Bridge",
    "primaryMovers": [
      "glutes",
      "core"
    ],
    "secondaryMovers": [
      "hamstrings"
    ],
    "quickCue": "Keep hips high and level as you lift one foot 2 inches off the floor at a time.",
    "topCue": "Top of a bilateral glute bridge with heels under knees and core braced.",
    "bottomCue": "One foot lifted off floor while belt buckle remains completely parallel to ceiling.",
    "cue": [
      "Bridge your hips up until shoulders, hips, and knees form a straight line.",
      "Brace your abs and squeeze your left glute while lifting your right foot 2 inches off the floor.",
      "Hold for 2 seconds without letting your right hip drop.",
      "Set the right foot down and alternate sides smoothly."
    ],
    "trap": "The 'Hip-Drop March' Trap: Letting the pelvis twist or drop every time a foot leaves the floor.",
    "science": "Anti-rotation pelvic control drill ideal for running single-leg stance stability.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_pull_apart",
    "name": "Band Pull-Apart",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Band_Pull_Apart",
    "primaryMovers": [
      "rear_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "side_delts"
    ],
    "quickCue": "Keep shoulders pressed down away from ears and pull the band straight to your sternum.",
    "topCue": "Standing tall, arms straight out at shoulder height holding band shoulder-width apart.",
    "bottomCue": "Band stretched across sternum with shoulder blades pinched together and arms out wide.",
    "cue": [
      "Hold a resistance band straight in front of you at chest height with palms facing down.",
      "Depress your shoulder blades away from your ears and keep elbows locked straight.",
      "Pull the band apart until it touches your sternum while squeezing your upper back.",
      "Take 2 full seconds to return to the starting width without letting the band go slack."
    ],
    "trap": "The 'Upper-Trap Shrug' Trap: Elevating shoulders toward ears during the pull.",
    "science": "High-rep horizontal abduction strengthens rear delts and rhomboids to reverse rounded desk posture.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_face_pull_with_external_rotation",
    "name": "Band Face Pull (with External Rotation)",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Band_Pull_Apart",
    "primaryMovers": [
      "rear_delts",
      "upper_back"
    ],
    "secondaryMovers": [
      "side_delts"
    ],
    "quickCue": "Pull thumbs beside your ears so your hands finish behind your elbows.",
    "topCue": "Band anchored at face height, arms extended forward with neutral thumbs-up grip.",
    "bottomCue": "Elbows high at shoulder level, thumbs rotated back beside ears, upper back squeezed.",
    "cue": [
      "Anchor a resistance band at face height and grip it with thumbs pointing toward you.",
      "Step back until the band is taut, brace your core, and set shoulders down.",
      "Pull the band toward your forehead while rotating thumbs backward beside your ears.",
      "Hold peak external rotation for 1 second before extending arms slowly."
    ],
    "trap": "The 'Elbows-First Row' Trap: Pulling hands to the chest with elbows behind hands misses the rotator cuff.",
    "science": "Combines rear-delt horizontal abduction with infraspinatus/teres minor external rotation.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_seated_row",
    "name": "Band Seated Row",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Seated_Cable_Rows",
    "primaryMovers": [
      "lats",
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Sit tall on a proud chest and drive elbows past your ribs\u2014do not lean back.",
    "topCue": "Seated with legs extended (or on bench), band looped securely around mid-feet.",
    "bottomCue": "Hands pulled to lower ribs with shoulder blades retracted and torso vertical.",
    "cue": [
      "Sit tall with legs extended and loop the center of a resistance band securely around the arches of your feet.",
      "Grip both handles/ends with palms facing each other and sit upright with chest lifted.",
      "Pull elbows straight back past your torso while squeezing shoulder blades together.",
      "Return slowly for 3 seconds until arms are fully extended."
    ],
    "trap": "The 'Torso-Rock Row' Trap: Leaning backward to pull the band instead of retracting the shoulder blades.",
    "science": "Accommodating band resistance peaks right at full scapular retraction.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_straight_arm_lat_pulldown",
    "name": "Band Straight-Arm Lat Pulldown",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Straight-Arm_Pulldown",
    "primaryMovers": [
      "lats"
    ],
    "secondaryMovers": [
      "core",
      "upper_back"
    ],
    "quickCue": "Keep elbows locked with a 10-degree bend and sweep hands down to your pockets.",
    "topCue": "Band anchored high, torso hinged 20 degrees forward, arms extended overhead.",
    "bottomCue": "Hands pressed down to outer thighs with lats flared and ribs braced.",
    "cue": [
      "Anchor a band high overhead and step back with torso hinged 20 degrees forward.",
      "Grip the band shoulder-width apart with arms straight and lats engaged.",
      "Sweep straight arms downward in an arc until hands touch the outsides of your thighs.",
      "Control the return overhead without letting your lower back arch."
    ],
    "trap": "The 'Triceps Pushdown' Trap: Bending the elbows past 15 degrees shifts load from lats to triceps.",
    "science": "Isolates shoulder extension through the latissimus dorsi without bicep fatigue.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_single_arm_lat_pulldown",
    "name": "Band Single-Arm Lat Pulldown",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "One-Arm_Lat_Pulldown",
    "primaryMovers": [
      "lats",
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Pull your elbow straight down into your side pocket while keeping shoulders level.",
    "topCue": "Half-kneeling or seated, band anchored high overhead, working arm extended.",
    "bottomCue": "Elbow tucked tightly into waist with palm rotated neutral at the bottom.",
    "cue": [
      "Anchor a band high overhead and kneel or sit tall facing the anchor.",
      "Grab the band with one hand and let your shoulder blade elevate gently at the top stretch.",
      "Drive your elbow straight down toward your hip pocket while keeping torso upright.",
      "Pause 1 second at the bottom before returning smoothly."
    ],
    "trap": "The 'Side-Crunch Lean' Trap: Leaning sideways to yank the band down.",
    "science": "Unilateral arc allows full lat elongation and peak contraction.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_high_row_rear_delt_&_upper_back",
    "name": "Band High Row (Rear Delt & Upper Back)",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Band_Pull_Apart",
    "primaryMovers": [
      "upper_back",
      "rear_delts"
    ],
    "secondaryMovers": [
      "side_delts"
    ],
    "quickCue": "Keep elbows high at shoulder height and pull hands toward your collarbones.",
    "topCue": "Band anchored at chest/shoulder height, arms extended forward with palms down.",
    "bottomCue": "Elbows flared high and back at 90 degrees with upper back contracted hard.",
    "cue": [
      "Anchor a band at shoulder height and grip with palms facing downward.",
      "Step back to create tension and brace your core.",
      "Row your elbows high and wide at shoulder level until hands reach collarbone height.",
      "Lower slowly for 3 seconds."
    ],
    "trap": "The 'Neck-Shrug' Trap: Hiking shoulders upward as elbows flare.",
    "science": "Targets rhomboids, mid-traps, and rear delts in the transverse plane.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_biceps_curl",
    "name": "Band Biceps Curl",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Standing_Biceps_Cable_Curl",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Stand on the center of the band and keep elbows pinned to your ribs.",
    "topCue": "Standing on band with feet hip-width apart, arms extended at sides, palms forward.",
    "bottomCue": "Forearms curled to shoulders against peak band tension at the top.",
    "cue": [
      "Stand on the middle of a resistance band with feet hip-width apart and grip the ends with palms forward.",
      "Lock your elbows against your sides.",
      "Curl hands smoothly toward your shoulders against increasing band tension.",
      "Control the lowering phase for 3 seconds so the band does not snap your arms down."
    ],
    "trap": "The 'Rapid Snap-Back' Trap: Letting the band yank arms downward skips eccentric muscle growth.",
    "science": "Band tension increases near the top of the curl where biceps leverage is strongest.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_hammer_curl",
    "name": "Band Hammer Curl",
    "category": "Upper Pull",
    "equipment": "Band",
    "slug": "Hammer_Curls",
    "primaryMovers": [
      "upper_back"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep thumbs on top and wrists neutral from bottom to top.",
    "topCue": "Standing on band with neutral palms facing thighs and elbows tucked.",
    "bottomCue": "Hands curled to shoulders with thumbs pointing straight up.",
    "cue": [
      "Stand on the center of the band and hold the ends with palms facing inward.",
      "Pin elbows tightly against your ribs.",
      "Curl thumbs straight up toward your shoulders while keeping wrists completely neutral.",
      "Lower under strict 3-second control."
    ],
    "trap": "The 'Shoulder Swing' Trap: Driving elbows forward to overcome peak top tension.",
    "science": "Overloads brachialis and brachioradialis at peak elbow flexion.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_chest_press_anchored_behind",
    "name": "Band Chest Press (Anchored Behind)",
    "category": "Upper Push",
    "equipment": "Band",
    "slug": "Cable_Chest_Press",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep ribs braced down against the backward pull and punch hands together at lockout.",
    "topCue": "Staggered athletic stance facing away from chest-height anchor, hands outside chest.",
    "bottomCue": "Arms extended straight ahead with hands together and core locked against backward pull.",
    "cue": [
      "Anchor a band at mid-chest height behind you and step forward into a staggered stance.",
      "Hold the band ends outside your chest with elbows angled 45 degrees from your torso.",
      "Press hands forward and slightly inward until arms reach full extension.",
      "Control the return until hands align with outer chest."
    ],
    "trap": "The 'Low-Back Arch' Trap: Letting the band pull your torso backward into lumbar hyperextension.",
    "science": "Horizontal standing pressing builds chest strength alongside anti-extension core stability.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_push_up_loop_across_upper_back",
    "name": "Band Push-Up (Loop Across Upper Back)",
    "category": "Upper Push",
    "equipment": "Band",
    "slug": "Pushups",
    "primaryMovers": [
      "chest",
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Hook the band across your shoulder blades\u2014not your neck\u2014and explode through lockout.",
    "topCue": "Band looped under palms and across upper back in a rigid high plank.",
    "bottomCue": "Chest hovering 1 inch off floor, then pressed to full lockout against peak band tension.",
    "cue": [
      "Loop a resistance band across your upper back and pin each end under your palms on the floor.",
      "Set a rigid plank with glutes squeezed and elbows tucked 45 degrees.",
      "Lower chest to 1 inch above the floor under control.",
      "Drive explosively to full lockout against peak accommodating band resistance."
    ],
    "trap": "The 'Neck-Band Slip' Trap: Letting the band slide up onto the cervical spine.",
    "science": "Matches the human strength curve by adding maximum resistance at triceps lockout.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_overhead_triceps_extension",
    "name": "Band Overhead Triceps Extension",
    "category": "Upper Push",
    "equipment": "Band",
    "slug": "Cable_Rope_Overhead_Triceps_Extension",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep upper arms locked beside your ears and extend forearms straight to the ceiling.",
    "topCue": "Standing on one end of band (or anchored low behind), hands behind head, elbows pointing up.",
    "bottomCue": "Arms extended straight overhead with elbows stationary.",
    "cue": [
      "Step on one end of a resistance band and hold the other end behind your head with both hands.",
      "Point your elbows straight upward and brace your abs so ribs stay down.",
      "Extend your elbows until arms are completely straight overhead.",
      "Lower slowly behind your head for 3 seconds."
    ],
    "trap": "The 'Elbow-Flare Out' Trap: Letting elbows bow wide outward during extension.",
    "science": "Loads the long head of the triceps in a stretched overhead position.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_triceps_pressdown",
    "name": "Band Triceps Pressdown",
    "category": "Upper Push",
    "equipment": "Band",
    "slug": "Triceps_Pushdown",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Lock elbows glued to your sides and spread the band ends apart at the bottom.",
    "topCue": "Band anchored overhead, elbows tucked to ribs at 90 degrees.",
    "bottomCue": "Arms locked straight at sides with palms turned outward at full extension.",
    "cue": [
      "Anchor a resistance band high overhead and grip both sides at chest height.",
      "Pin your upper arms vertically against your ribs.",
      "Press hands straight down until elbows are completely locked out.",
      "Return slowly to 90 degrees without letting elbows drift forward."
    ],
    "trap": "The 'Shoulder-Roll Push' Trap: Rounding shoulders forward to press the band down.",
    "science": "High-tension elbow extension with zero joint stress.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_chest_fly_anchored_behind",
    "name": "Band Chest Fly (Anchored Behind)",
    "category": "Upper Push",
    "equipment": "Band",
    "slug": "Cable_Crossover",
    "primaryMovers": [
      "chest"
    ],
    "secondaryMovers": [
      "front_delts"
    ],
    "quickCue": "Keep a soft 15-degree bend in your elbows and bring wrists together in front of your sternum.",
    "topCue": "Staggered stance facing away from anchor, arms opened wide at chest height.",
    "bottomCue": "Hands touching in front of chest with pecs squeezed hard.",
    "cue": [
      "Anchor a band at chest height behind you and step forward into a staggered stance.",
      "Start with arms wide at chest height and a fixed 15-degree bend in your elbows.",
      "Sweep arms forward in a wide hugging arc until hands meet in front of your chest.",
      "Control the opening back to chest plane without letting elbows drop behind shoulders."
    ],
    "trap": "The 'Pressing the Fly' Trap: Bending elbows deeply and pressing instead of hugging.",
    "science": "Maintains peak pectoral tension right at full horizontal adduction.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_overhead_shoulder_press",
    "name": "Band Overhead Shoulder Press",
    "category": "Shoulders",
    "equipment": "Band",
    "slug": "Standing_Military_Press",
    "primaryMovers": [
      "front_delts",
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Stand on the band, keep elbows slightly forward, and punch straight overhead.",
    "topCue": "Standing on band with feet hip-width apart, hands at shoulder height, elbows forward.",
    "bottomCue": "Arms locked straight overhead with biceps framing ears and glutes squeezed.",
    "cue": [
      "Stand on the center of a resistance band with feet hip-width apart and bring ends to shoulder height.",
      "Keep elbows angled 30 degrees forward and brace your core and glutes.",
      "Press hands straight overhead to full lockout.",
      "Lower slowly back to shoulder height."
    ],
    "trap": "The 'Rib-Flare Lean' Trap: Arching the lower back as band tension peaks overhead.",
    "science": "Vertical pressing with accommodating resistance that challenges lockout stability.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_lateral_raise",
    "name": "Band Lateral Raise",
    "category": "Shoulders",
    "equipment": "Band",
    "slug": "Side_Lateral_Raise",
    "primaryMovers": [
      "side_delts"
    ],
    "secondaryMovers": [
      "upper_back"
    ],
    "quickCue": "Stand on the band with one or both feet and push knuckles toward the side walls.",
    "topCue": "Standing on band, hands at sides with soft elbow bend.",
    "bottomCue": "Arms raised to shoulder height in a 20-degree forward scapular plane.",
    "cue": [
      "Step on the middle of a resistance band and hold the ends at your sides.",
      "Set shoulder blades down and keep a slight bend in your elbows.",
      "Raise arms outward to shoulder height in a slight forward Y-angle.",
      "Lower slowly for 3 seconds."
    ],
    "trap": "The 'Trap Hike' Trap: Shrugging shoulders upward to overcome top band tension.",
    "science": "Targets lateral deltoids with progressive tension at peak abduction.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_external_rotation_elbow_at_side",
    "name": "Band External Rotation (Elbow at Side)",
    "category": "Shoulders",
    "equipment": "Band",
    "slug": "External_Rotation_With_Band",
    "primaryMovers": [
      "rear_delts",
      "upper_back"
    ],
    "secondaryMovers": [],
    "quickCue": "Pin a rolled towel between your elbow and ribs\u2014rotate strictly around your upper arm.",
    "topCue": "Standing sideways to waist-high anchor, elbow bent 90 degrees pinned to ribs, forearm across belly.",
    "bottomCue": "Forearm rotated outward 45\u201360 degrees while elbow stays glued to your side.",
    "cue": [
      "Anchor a light band at elbow height and stand sideways with your working elbow bent at 90 degrees.",
      "Pin a folded towel between your elbow and ribs so your upper arm cannot move.",
      "Rotate your forearm outward away from your stomach as far as comfortable.",
      "Return slowly for 3 seconds."
    ],
    "trap": "The 'Elbow-Wing' Trap: Letting the elbow lift away from the ribs fakes rotation.",
    "science": "Isolates infraspinatus and teres minor to protect the rotator cuff during heavy pressing.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_front_raise",
    "name": "Band Front Raise",
    "category": "Shoulders",
    "equipment": "Band",
    "slug": "Front_Raise_And_Pullover",
    "primaryMovers": [
      "front_delts"
    ],
    "secondaryMovers": [
      "side_delts",
      "core"
    ],
    "quickCue": "Keep thumbs pointing up and raise straight arms to eye level without leaning back.",
    "topCue": "Standing on band, hands in front of thighs with thumbs forward.",
    "bottomCue": "Arms raised horizontally to eye level with shoulders packed down.",
    "cue": [
      "Stand on the center of a resistance band with feet hip-width apart.",
      "Grip the band ends in front of your thighs with thumbs pointing forward.",
      "Raise straight arms smoothly to eye level while keeping abs braced.",
      "Lower slowly for 3 seconds."
    ],
    "trap": "The 'Sway-Back' Trap: Leaning torso backward as band tension increases.",
    "science": "Controlled anterior deltoid isolation with progressive resistance.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_squats_looped_under_feet_&_shoulders",
    "name": "Band Squats (Looped Under Feet & Shoulders)",
    "category": "Lower",
    "equipment": "Band",
    "slug": "Barbell_Squat",
    "primaryMovers": [
      "quads",
      "glutes"
    ],
    "secondaryMovers": [
      "core",
      "adductors"
    ],
    "quickCue": "Keep chest upright and drive explosively out of the hole into peak top band tension.",
    "topCue": "Standing on band with feet shoulder-width apart, band looped over shoulders.",
    "bottomCue": "Hip crease below knees at bottom, driven to full lockout against peak tension.",
    "cue": [
      "Stand on the center of a long resistance band with feet shoulder-width apart and loop the top over your shoulders.",
      "Hold the band near your collarbones to keep it secure and brace your core.",
      "Squat down until thighs are at least parallel to the floor.",
      "Drive forcefully through mid-foot to full hip and knee extension."
    ],
    "trap": "The 'Forward Fold' Trap: Letting the band pull your upper back forward into a hinge.",
    "science": "Accommodating resistance overloads the top half of the squat where quads and glutes are strongest.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_romanian_deadlift",
    "name": "Band Romanian Deadlift",
    "category": "Lower",
    "equipment": "Band",
    "slug": "Romanian_Deadlift",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Push hips straight back with a flat spine and snap hips forward against peak band tension.",
    "topCue": "Standing on band with feet hip-width apart, gripping band low near knees.",
    "bottomCue": "Hips hinged backward with flat back and loaded hamstrings, then driven to full lockout.",
    "cue": [
      "Stand on the middle of a resistance band with feet hip-width apart and grip the band low enough to create tension.",
      "Unlock knees 15 degrees and lock shoulder blades back.",
      "Push hips straight backward until hamstrings reach full stretch.",
      "Snap hips forward to full standing lockout against strong band resistance."
    ],
    "trap": "The 'Rounded Back' Trap: Reaching lower by rounding the lumbar spine.",
    "science": "Creates intense lockout glute and hamstring contraction without spinal compression.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_good_morning",
    "name": "Band Good Morning",
    "category": "Lower",
    "equipment": "Band",
    "slug": "Good_Morning",
    "primaryMovers": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMovers": [
      "upper_back",
      "core"
    ],
    "quickCue": "Anchor the band behind your neck/traps\u2014never on your head\u2014and push hips straight back.",
    "topCue": "Standing on band, top loop resting comfortably across upper traps, hands holding band at chest.",
    "bottomCue": "Torso hinged to 45 degrees with flat spine and deep hamstring stretch.",
    "cue": [
      "Stand on a resistance band with feet hip-width apart and place the top loop across your upper traps.",
      "Hold the front of the band with both hands to take any pressure off your neck.",
      "Unlock knees slightly and hinge hips straight back until torso reaches 45 degrees.",
      "Drive hips forward to stand tall."
    ],
    "trap": "The 'Neck-Pull' Trap: Letting the band sit on the cervical spine instead of the upper traps.",
    "science": "Trains posterior chain hip-hinge mechanics with smooth ascending resistance.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_glute_bridge_mini_band_above_knees",
    "name": "Band Glute Bridge (Mini-Band Above Knees)",
    "category": "Lower",
    "equipment": "Band",
    "slug": "Barbell_Glute_Bridge",
    "primaryMovers": [
      "glutes",
      "abductors"
    ],
    "secondaryMovers": [
      "hamstrings",
      "core"
    ],
    "quickCue": "Press knees outward against the band while driving heels into the floor.",
    "topCue": "Supine bridge setup with mini-band 2 inches above knees.",
    "bottomCue": "Hips fully extended with knees actively pushed wide against band tension.",
    "cue": [
      "Place a loop band 2 inches above your knees and lie back with feet flat hip-width apart.",
      "Press knees outward so shins stay vertical and band stays taut.",
      "Drive through your heels to raise hips into a straight line with torso and thighs.",
      "Hold peak squeeze for 2 seconds before lowering slowly."
    ],
    "trap": "The 'Knee-Cave' Trap: Letting the band pull knees inward during the lift.",
    "science": "Simultaneously trains hip extension (glute max) and hip abduction (glute medius).",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "banded_clamshell",
    "name": "Banded Clamshell",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Groiners",
    "primaryMovers": [
      "abductors",
      "glutes"
    ],
    "secondaryMovers": [
      "core"
    ],
    "quickCue": "Keep heels glued together and open your top knee without rolling your pelvis backward.",
    "topCue": "Side-lying with knees bent 45 degrees, heels stacked, mini-band above knees.",
    "bottomCue": "Top knee opened wide like a clamshell while hips remain stacked vertically.",
    "cue": [
      "Lie on your side with knees bent at 45 degrees, heels together, and a loop band just above your knees.",
      "Place your top hand on your hip bone to ensure your pelvis stays stacked vertically.",
      "Keep heels touching and open your top knee upward against the band.",
      "Pause 2 seconds at the top and lower slowly for 3 seconds."
    ],
    "trap": "The 'Pelvic Roll-Back' Trap: Rolling your torso backward to fake extra knee opening.",
    "science": "Targeted gluteus medius external-rotation armor to prevent runner's knee and hip drop.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_lateral_monster_walk",
    "name": "Band Lateral Monster Walk",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Monster_Walk",
    "primaryMovers": [
      "abductors",
      "glutes"
    ],
    "secondaryMovers": [
      "quads",
      "core"
    ],
    "quickCue": "Keep toes pointing straight ahead and never let your feet come closer than hip-width.",
    "topCue": "Loop band around ankles or calves, quarter-squat athletic stance.",
    "bottomCue": "Wide controlled lateral steps maintaining constant band tension and level head.",
    "cue": [
      "Place a loop band around your ankles (or just below knees) and drop into a quarter squat.",
      "Keep toes pointing straight forward\u2014do not let feet turn outward.",
      "Step wide to the side with your lead foot, then step halfway in with your trail foot.",
      "Keep hips low and level for 12\u201315 steps each direction."
    ],
    "trap": "The 'Toe-Out Duck Walk' Trap: Turning toes outward lets the hip flexors take over from glute medius.",
    "science": "Ankle-level band placement creates a long lever arm for intense gluteus medius endurance.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_terminal_knee_extension_tke",
    "name": "Band Terminal Knee Extension (TKE)",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Leg_Extensions",
    "primaryMovers": [
      "quads"
    ],
    "secondaryMovers": [
      "calves"
    ],
    "quickCue": "Drive the back of your knee straight into full lockout and squeeze your VMO quad.",
    "topCue": "Band anchored behind knee at knee height, working knee bent 30 degrees with heel lifted.",
    "bottomCue": "Working knee driven completely straight with heel planted and quad flexed hard.",
    "cue": [
      "Anchor a resistance band at knee height and loop it behind the back of your working knee.",
      "Step back until the band is taut, letting your working knee bend slightly with heel slightly raised.",
      "Press your heel down and drive your knee straight into full quad lockout.",
      "Hold the quad squeeze for 2 seconds before letting the knee bend smoothly forward."
    ],
    "trap": "The 'Hip-Snap' Trap: Throwing the hips backward instead of extending the knee joint.",
    "science": "Zero-impact closed-chain VMO isolation ideal for patellar tendon health and knee rehab.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_seated_ankle_dorsiflexion_tibialis_pull",
    "name": "Band Seated Ankle Dorsiflexion (Tibialis Pull)",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Ankle_Circles",
    "primaryMovers": [
      "tibialis"
    ],
    "secondaryMovers": [],
    "quickCue": "Pull your toes straight back toward your shin against the band\u2014keep your heel planted.",
    "topCue": "Seated with leg straight, band anchored in front and looped over top of forefoot.",
    "bottomCue": "Foot pulled back into full dorsiflexion against band resistance.",
    "cue": [
      "Sit on the floor or bench with leg straight and loop an anchored band over the top of your forefoot.",
      "Keep your heel planted motionless on the floor.",
      "Pull your toes and forefoot straight back toward your shin against the band.",
      "Pause 1 second at peak dorsiflexion before returning slowly."
    ],
    "trap": "The 'Knee-Bend Assist' Trap: Bending the knee to pull the band backward.",
    "science": "Direct resistance training for the tibialis anterior to bulletproof shins against running impact.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_seated_plantarflexion_calf_press",
    "name": "Band Seated Plantarflexion (Calf Press)",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Seated_Calf_Raise",
    "primaryMovers": [
      "calves"
    ],
    "secondaryMovers": [],
    "quickCue": "Press through the ball of your foot and big-toe knuckle\u2014do not let the band slip off.",
    "topCue": "Seated with leg straight, band held in hands and looped securely across ball of foot.",
    "bottomCue": "Ankle pointed forward into full plantarflexion with 2-second peak hold.",
    "cue": [
      "Sit tall with your leg straight and wrap the center of a band securely around the ball of your foot.",
      "Pull the band ends toward your hips to set strong tension while your foot is pulled toward your shin.",
      "Press the ball of your foot forward as far as possible into full plantarflexion.",
      "Return slowly into a deep ankle stretch."
    ],
    "trap": "The 'Toe-Curl Grip' Trap: Curling toes instead of moving at the ankle joint.",
    "science": "Isolates gastrocnemius and soleus smoothly with zero axial spine load.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_standing_hip_flexor_march",
    "name": "Band Standing Hip Flexor March",
    "category": "Calves & Hips",
    "equipment": "Band",
    "slug": "Knee_Tucks",
    "primaryMovers": [
      "core",
      "quads"
    ],
    "secondaryMovers": [
      "abductors"
    ],
    "quickCue": "Drive one knee above hip crease against the band while standing tall on a locked stance glute.",
    "topCue": "Mini-band looped around balls of both feet, standing tall with hand on wall if needed.",
    "bottomCue": "Working knee driven above 90 degrees with foot dorsiflexed and torso vertical.",
    "cue": [
      "Loop a mini-band around the arches/balls of both feet and stand tall.",
      "Squeeze your stance glute and brace your abs.",
      "Drive your working knee upward above hip level against the band tension.",
      "Hold for 1 second at the top and lower smoothly."
    ],
    "trap": "The 'Backward Lean' Trap: Leaning torso back to yank the knee up.",
    "science": "Strengthens psoas major and iliacus through active hip flexion for late-run stride mechanics.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_pallof_press_anti_rotation",
    "name": "Band Pallof Press (Anti-Rotation)",
    "category": "Core",
    "equipment": "Band",
    "slug": "Pallof_Press",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "glutes",
      "chest"
    ],
    "quickCue": "Press hands straight out from your sternum\u2014refuse to let the band pull your hands sideways.",
    "topCue": "Standing sideways to chest-height anchor, athletic quarter-squat stance, hands at sternum.",
    "bottomCue": "Arms locked straight ahead with hands centered on sternum and hips/shoulders square.",
    "cue": [
      "Anchor a band at sternum height and stand sideways with feet shoulder-width apart.",
      "Hold the band at the center of your chest with both hands and step out to create strong tension.",
      "Press your hands straight forward until elbows are locked out without letting the band pull you toward the anchor.",
      "Hold 2 full seconds at full extension before returning hands to your chest."
    ],
    "trap": "The 'Shoulder-Twist' Trap: Letting arms drift toward the anchor or leaning into the band.",
    "science": "Gold-standard anti-rotation core exercise protecting the lumbar spine during rotational sports.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_half_kneeling_woodchop_high_to_low",
    "name": "Band Half-Kneeling Woodchop (High-to-Low)",
    "category": "Core",
    "equipment": "Band",
    "slug": "Cable_Woodchoppers",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "shoulders",
      "glutes"
    ],
    "quickCue": "Rotate through your ribcage and shoulders while keeping your front knee completely still.",
    "topCue": "Half-kneeling sideways to high anchor, inside knee down, hands gripping band overhead.",
    "bottomCue": "Arms pulled diagonally across torso to outside hip with front knee still.",
    "cue": [
      "Set up in a half-kneeling stance sideways to a high band anchor (outside knee up).",
      "Grip the band with straight arms above your inside shoulder.",
      "Rotate your ribcage diagonally downward to pull hands toward your outside hip pocket.",
      "Control the return upward without letting your front knee wobble."
    ],
    "trap": "The 'Hip-Sway Chop' Trap: Swinging the hips side-to-side instead of rotating the thoracic spine.",
    "science": "Integrates diagonal oblique slings across the torso while stabilizing the pelvis.",
    "weight": 0,
    "reps": 12
  },
  {
    "id": "band_dead_bug_overhead_anchor",
    "name": "Band Dead Bug (Overhead Anchor)",
    "category": "Core",
    "equipment": "Band",
    "slug": "Dead_Bug",
    "primaryMovers": [
      "core"
    ],
    "secondaryMovers": [
      "lats"
    ],
    "quickCue": "Pull the band straight over your chest to engage lats and lock your lower back to the floor.",
    "topCue": "Lying supine facing away from low anchor, holding band taut over chest, knees bent 90 degrees.",
    "bottomCue": "One leg extended toward floor while hands hold band steady over chest and low back stays flat.",
    "cue": [
      "Lie on your back with your head toward a low band anchor and hold the band straight above your chest.",
      "The downward pull of the band engages your lats and helps press your lower back flat to the floor.",
      "Lift knees to 90 degrees and slowly extend one leg until heel hovers 2 inches above the floor.",
      "Return to center and alternate legs while keeping the band motionless."
    ],
    "trap": "The 'Arm-Drift' Trap: Letting the band pull hands back behind your head as your leg extends.",
    "science": "Lat-anchored band tension reflexively fires the anterior core for superior lumbar control.",
    "weight": 0,
    "reps": 12
  }
];

  let cachedRemoteDb = null;

  function normalizeSlug(slug, name) {
    if (name) {
      const nameKey = String(name).trim().replace(/\s+/g, '_');
      if (SLUG_CORRECTIONS[nameKey]) return SLUG_CORRECTIONS[nameKey];
    }
    if (slug && SLUG_CORRECTIONS[slug]) return SLUG_CORRECTIONS[slug];
    return slug || 'Dumbbell_Bench_Press';
  }

  function getImagesForExercise(ex) {
    if (!ex) return { top: '', bottom: '' };
    if (ex.customPhotoTop && ex.customPhotoBottom) {
      return { top: ex.customPhotoTop, bottom: ex.customPhotoBottom };
    }
    const slug = normalizeSlug(ex.slug, ex.name);
    return {
      top: `${IMG_BASE}/${slug}/0.jpg`,
      bottom: `${IMG_BASE}/${slug}/1.jpg`
    };
  }

  function normalizeTo14Muscles(arr) {
    if (!Array.isArray(arr)) return [];
    const alias = {
      quad: 'quads', quadriceps: 'quads',
      hamstring: 'hamstrings',
      glute: 'glutes',
      lat: 'lats',
      back: 'upper_back', traps: 'upper_back', rhomboids: 'upper_back', biceps: 'upper_back',
      pec: 'chest', pecs: 'chest',
      shoulder: 'front_delts', shoulders: 'side_delts', triceps: 'front_delts',
      calf: 'calves', soleus: 'calves', gastrocnemius: 'calves',
      shin: 'tibialis',
      groin: 'adductors', adductor: 'adductors',
      hip: 'abductors', abductor: 'abductors',
      abs: 'core', obliques: 'core'
    };
    const out = [];
    arr.forEach((raw) => {
      const k = String(raw || '').trim().toLowerCase();
      const mapped = MUSCLE_TAXONOMY[k] ? k : (alias[k] || null);
      if (mapped && !out.includes(mapped)) out.push(mapped);
    });
    return out;
  }

  function inferMoversFromText(text) {
    const q = String(text || '').toLowerCase();
    const prim = [];
    const sec = [];
    if (/squat|lunge|quad|leg extension/.test(q)) prim.push('quads');
    if (/deadlift|rdl|hamstring|curl/.test(q) && !/bicep|hammer/.test(q)) prim.push('hamstrings');
    if (/glute|hip thrust|bridge|clamshell/.test(q)) prim.push('glutes');
    if (/row|pulldown|lat|pullover/.test(q)) prim.push('lats', 'upper_back');
    if (/bench|press|push-up|pushup|fly|chest/.test(q) && !/shoulder|overhead|pallof/.test(q)) prim.push('chest');
    if (/overhead|shoulder|arnold|pike|front raise/.test(q)) prim.push('front_delts', 'side_delts');
    if (/lateral raise/.test(q)) prim.push('side_delts');
    if (/rear delt|face pull|pull-apart/.test(q)) prim.push('rear_delts', 'upper_back');
    if (/calf|plantar/.test(q)) prim.push('calves');
    if (/tibialis|dorsiflexion/.test(q)) prim.push('tibialis');
    if (/copenhagen|sumo|cossack|adduct/.test(q)) prim.push('adductors');
    if (/abduct|clamshell|monster walk/.test(q)) prim.push('abductors');
    if (/plank|crunch|dead bug|bird-dog|hollow|russian|pallof|woodchop|carry|core/.test(q)) prim.push('core');
    if (prim.length === 0) prim.push('core');
    return { primaryMovers: [...new Set(prim)], secondaryMovers: sec };
  }

  // Reads basement_custom_catalog strictly as an Array (matching BasementDB)
  function getCustomCatalogArray() {
    try {
      const raw = localStorage.getItem('basement_custom_catalog');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === 'object') {
        return Object.values(parsed).filter((x) => x && typeof x === 'object' && x.name);
      }
      return [];
    } catch (_e) {
      return [];
    }
  }

  function getAllExercises() {
    const customArr = getCustomCatalogArray();
    const merged = new Map();

    BASE_EXERCISES.forEach((base) => {
      merged.set(base.name.toLowerCase(), { ...base });
    });

    customArr.forEach((override) => {
      if (!override || typeof override !== 'object' || !override.name) return;
      const lookupName = override.name.toLowerCase();
      const existing = merged.get(lookupName);
      if (existing) {
        merged.set(lookupName, {
          ...existing,
          ...override,
          slug: override.slug ? normalizeSlug(override.slug, override.name) : existing.slug,
          quickCue: override.quickCue || existing.quickCue,
          topCue: override.topCue || existing.topCue,
          bottomCue: override.bottomCue || existing.bottomCue,
          cue: Array.isArray(override.cue) && override.cue.length ? override.cue : existing.cue,
          trap: override.trap || existing.trap,
          science: override.science || existing.science
        });
      } else {
        merged.set(lookupName, {
          id: override.id || lookupName.replace(/[^a-z0-9]+/g, '_'),
          name: override.name,
          category: override.category || 'Upper Push',
          equipment: override.equipment || 'Dumbbell',
          slug: normalizeSlug(override.slug, override.name),
          primaryMovers: Array.isArray(override.primaryMovers) && override.primaryMovers.length ? override.primaryMovers : ['core'],
          secondaryMovers: Array.isArray(override.secondaryMovers) ? override.secondaryMovers : [],
          quickCue: override.quickCue || 'Control the eccentric tempo and maintain braced posture throughout.',
          topCue: override.topCue || 'Set joint alignment and brace core before initiating movement.',
          bottomCue: override.bottomCue || 'Reach controlled end-range tension without losing neutral spine.',
          cue: Array.isArray(override.cue) && override.cue.length ? override.cue : [
            'Set stable base and pack shoulder blades down.',
            'Initiate movement with controlled 3-second eccentric.',
            'Pause briefly at peak tension without bouncing.',
            'Drive smoothly back to starting alignment.'
          ],
          trap: override.trap || 'Rushing the eccentric phase or using momentum to finish reps.',
          science: override.science || 'Controlled mechanical tension builds joint resilience and muscular hypertrophy.',
          isCustom: true,
          ...override
        });
      }
    });

    return Array.from(merged.values());
  }

  function findByName(name) {
    if (!name) return null;
    const q = String(name).trim().toLowerCase();
    const all = getAllExercises();
    return all.find((e) => e.name.toLowerCase() === q) ||
           all.find((e) => e.name.toLowerCase().includes(q)) ||
           null;
  }

  async function fetchRemoteExerciseDb() {
    if (Array.isArray(cachedRemoteDb) && cachedRemoteDb.length) return cachedRemoteDb;
    try {
      const res = await fetch(DB_INDEX_URL);
      if (!res.ok) return [];
      const data = await res.json();
      cachedRemoteDb = Array.isArray(data) ? data : [];
      return cachedRemoteDb;
    } catch (_e) {
      return [];
    }
  }

  async function resolveExerciseAsync(name, meta = {}) {
    const existing = findByName(name);
    if (existing) return existing;

    const remoteDb = await fetchRemoteExerciseDb();
    const q = String(name || '').trim().toLowerCase();
    const words = q.split(/\s+/).filter((w) => w.length > 2);

    let bestMatch = null;
    let bestScore = 0;

    for (const item of remoteDb) {
      const itemName = String(item.name || '').toLowerCase();
      let score = 0;
      if (itemName === q) score += 100;
      else if (itemName.includes(q) || q.includes(itemName)) score += 40;
      for (const w of words) {
        if (itemName.includes(w)) score += 10;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMatch = item;
      }
    }

    const slug = bestMatch && bestMatch.id ? bestMatch.id : normalizeSlug(meta.slug, name);
    const inferred = inferMoversFromText(name);
    const resolved = {
      id: q.replace(/[^a-z0-9]+/g, '_'),
      name: String(name || 'Custom Exercise').trim(),
      category: meta.category || 'Upper Push',
      equipment: meta.equipment || 'Dumbbell',
      slug,
      primaryMovers: Array.isArray(meta.primaryMovers) && meta.primaryMovers.length ? meta.primaryMovers : inferred.primaryMovers,
      secondaryMovers: Array.isArray(meta.secondaryMovers) ? meta.secondaryMovers : inferred.secondaryMovers,
      quickCue: meta.quickCue || 'Control the 3-second lowering phase and hold crisp alignment at peak tension.',
      topCue: (bestMatch && bestMatch.instructions && bestMatch.instructions[0]) || meta.topCue || 'Set stable posture and brace core.',
      bottomCue: (bestMatch && bestMatch.instructions && bestMatch.instructions[1]) || meta.bottomCue || 'Reach full controlled range of motion.',
      cue: (bestMatch && Array.isArray(bestMatch.instructions) && bestMatch.instructions.length >= 2)
        ? bestMatch.instructions.slice(0, 4)
        : (meta.cue || [
            'Establish balanced stance and neutral spine.',
            'Lower under strict 3-second eccentric control.',
            'Hold 1-second isometric squeeze at peak tension.',
            'Return smoothly to start without momentum.'
          ]),
      trap: meta.trap || 'Using body English or cutting range of motion short under fatigue.',
      science: meta.science || 'Custom AI-selected movement targeting balanced joint stability and hypertrophy.',
      isCustom: true,
      aiIntroduced: Boolean(meta.aiIntroduced)
    };

    try {
      const arr = getCustomCatalogArray();
      const idx = arr.findIndex((x) => x.name && x.name.toLowerCase() === resolved.name.toLowerCase());
      if (idx >= 0) arr[idx] = { ...arr[idx], ...resolved };
      else arr.push(resolved);
      localStorage.setItem('basement_custom_catalog', JSON.stringify(arr));
      if (global.BasementDB && typeof global.BasementDB.syncCustomCatalogItemToCloud === 'function') {
        global.BasementDB.syncCustomCatalogItemToCloud(resolved);
      }
    } catch (_e) {}

    return resolved;
  }

  global.BasementExercises = {
    IMG_BASE,
    DB_INDEX_URL,
    MUSCLE_TAXONOMY,
    SLUG_CORRECTIONS,
    BASE_EXERCISES,
    normalizeSlug,
    getImagesForExercise,
    normalizeTo14Muscles,
    inferMoversFromText,
    getCustomCatalogArray,
    getAllExercises,
    findByName,
    fetchRemoteExerciseDb,
    resolveExerciseAsync
  };
})(typeof window !== 'undefined' ? window : globalThis);
