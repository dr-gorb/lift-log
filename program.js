// Lift Log program data. Edit freely: history is keyed by exercise `id`,
// so you can rename an exercise without losing its history.
//
// Exercise fields:
//   id        unique key (never change once you have logged it)
//   name      display name
//   sets      number of working sets
//   min,max   rep range for double progression
//   perSide   true if reps are per leg / per side
//   rest      rest time in seconds
//   inc       weight increment in lb (per hand for dumbbells)
//   type      'weight' (default) | 'assisted' (lower = better) | 'bodyweight' | 'power'
//   perHand   true if dumbbell weight is logged per hand
//   failure   'last' | 'all' | 'near' | 'none'
//   dropLast  true if the last set is a drop set (excluded from progression checks)
//   cue       coaching cue

window.PROGRAM = {
  name: 'Lift Log 4-Day Hypertrophy + Golf',
  warmup: {
    title: '5-min golf mobility warm-up',
    items: ['Thoracic open-books ×8/side', '90/90 hip switches ×8', 'Band pull-aparts ×15', 'Cat-cow ×8'],
    note: 'Add 1–3 ramp-up sets before the first heavy lift.'
  },
  days: [
    {
      id: 'A', name: 'Day A – Push', focus: 'Chest focus',
      exercises: [
        { id: 'bench', name: 'Barbell Bench Press', sets: 3, min: 6, max: 10, rest: 150, inc: 5, failure: 'near', cue: 'Shoulder blades pinned, feet planted, touch mid-chest' },
        { id: 'incline_db', name: 'Incline DB Press (30°)', sets: 3, min: 8, max: 12, rest: 120, inc: 5, perHand: true, failure: 'last', cue: 'Control the stretch at the bottom' },
        { id: 'pec_deck', name: 'Pec Deck / Machine Fly', sets: 3, min: 10, max: 15, rest: 75, inc: 5, failure: 'all', cue: 'Stretch deep, squeeze 1 s' },
        { id: 'db_shoulder', name: 'Seated DB Shoulder Press', sets: 3, min: 8, max: 12, rest: 120, inc: 5, perHand: true, failure: 'last', cue: 'Ribs down, no arching' },
        { id: 'lateral', name: 'Cable Lateral Raise', sets: 3, min: 12, max: 20, rest: 60, inc: 2.5, failure: 'all', cue: 'Lead with the elbow' },
        { id: 'pushdown', name: 'Rope Triceps Pushdown', sets: 3, min: 10, max: 15, rest: 60, inc: 2.5, failure: 'all', cue: 'Elbows pinned, split the rope' }
      ]
    },
    {
      id: 'B', name: 'Day B – Pull', focus: 'Back + Biceps',
      exercises: [
        { id: 'assisted_pullup', name: 'Assisted Pull-up', sets: 3, min: 6, max: 10, rest: 120, inc: 5, type: 'assisted', failure: 'last', cue: 'Lower assistance = stronger' },
        { id: 'machine_row', name: 'Machine Row', sets: 3, min: 8, max: 12, rest: 120, inc: 5, failure: 'last', cue: 'Chest on pad, pull to lower ribs' },
        { id: 'lat_pulldown', name: 'Neutral-Grip Lat Pulldown', sets: 3, min: 8, max: 12, rest: 90, inc: 5, failure: 'last', cue: 'Drive elbows to hips' },
        { id: 'rear_delt', name: 'Rear Delt Fly', sets: 3, min: 12, max: 15, rest: 60, inc: 2.5, failure: 'all', cue: 'Posture plus golf shoulder health' },
        { id: 'bayesian_curl', name: 'Bayesian Cable Curl', sets: 3, min: 10, max: 15, rest: 60, inc: 2.5, failure: 'all', dropLast: true, cue: 'Arm behind torso; last set is a drop set' },
        { id: 'hammer_preacher', name: 'Hammer Preacher Curl', sets: 3, min: 8, max: 12, rest: 60, inc: 2.5, failure: 'all', cue: 'Full stretch, no swinging' },
        { id: 'knee_raise', name: 'Hanging Knee Raise', sets: 2, min: 10, max: 15, rest: 60, inc: 0, type: 'bodyweight', failure: 'all', cue: 'Curl the pelvis up, no swinging' }
      ]
    },
    {
      id: 'C', name: 'Day C – Legs + Golf Core', focus: 'Legs, single-leg stability, anti-rotation',
      exercises: [
        { id: 'hack_squat', name: 'Hack Squat or Leg Press', sets: 3, min: 8, max: 12, rest: 150, inc: 10, failure: 'near', cue: 'Full depth you can control' },
        { id: 'rdl', name: 'Romanian Deadlift', sets: 3, min: 8, max: 12, rest: 150, inc: 5, failure: 'near', cue: 'Hinge, flat back; builds golf posture' },
        { id: 'split_squat', name: 'Bulgarian Split Squat', sets: 2, min: 8, max: 12, perSide: true, rest: 90, inc: 5, perHand: true, failure: 'last', cue: 'Single-leg stability' },
        { id: 'hip_thrust', name: 'Hip Thrust', sets: 3, min: 8, max: 12, rest: 90, inc: 10, failure: 'last', cue: 'Glutes drive hip speed in the swing' },
        { id: 'leg_curl', name: 'Seated Leg Curl', sets: 3, min: 10, max: 15, rest: 60, inc: 5, failure: 'all', cue: 'Slow eccentric' },
        { id: 'woodchop', name: 'Cable Woodchop (high→low)', sets: 3, min: 10, max: 12, perSide: true, rest: 45, inc: 2.5, failure: 'none', cue: 'Rotate from the hips, like the downswing; superset with Pallof' },
        { id: 'pallof', name: 'Pallof Press', sets: 2, min: 10, max: 12, perSide: true, rest: 45, inc: 2.5, failure: 'none', cue: 'Anti-rotation; resist the twist' }
      ]
    },
    {
      id: 'D', name: 'Day D – Upper', focus: 'Chest #2 + Rotational Power',
      exercises: [
        { id: 'medball_throw', name: 'Med Ball Rotational Throw', sets: 3, min: 6, max: 6, perSide: true, rest: 60, inc: 2, type: 'power', failure: 'none', cue: 'Do first while fresh; max intent, speed > weight' },
        { id: 'incline_press', name: 'Incline Barbell / Smith Press', sets: 3, min: 6, max: 10, rest: 150, inc: 5, failure: 'near', cue: 'Upper chest' },
        { id: 'chest_press', name: 'Machine Chest Press', sets: 3, min: 8, max: 12, rest: 90, inc: 5, failure: 'last', cue: 'Safe to push to failure' },
        { id: 'sa_row', name: 'Single-Arm Cable Row (rotate through)', sets: 3, min: 10, max: 12, perSide: true, rest: 60, inc: 2.5, failure: 'last', cue: 'Let the torso rotate' },
        { id: 'cable_fly_lh', name: 'Low-to-High Cable Fly', sets: 3, min: 12, max: 15, rest: 60, inc: 2.5, failure: 'all', cue: 'Upper-chest squeeze' },
        { id: 'face_pull', name: 'Face Pull', sets: 2, min: 12, max: 20, rest: 60, inc: 2.5, failure: 'all', cue: 'External rotation at the end' },
        { id: 'cable_crunch', name: 'Cable Crunch', sets: 3, min: 10, max: 15, rest: 60, inc: 5, failure: 'all', cue: "Round the spine, don't hip-hinge" }
      ]
    }
  ],
  failureRules: {
    last: { label: 'Last set to failure', detail: 'Sets 1–2 at RIR 2, last set to failure (RIR 0).' },
    all:  { label: 'All sets near failure', detail: 'Isolation work: every set at RIR 0–1.' },
    near: { label: 'Near failure, no grinding', detail: 'Heavy compound with no spotter: last set at RIR 1. Never grind to true failure.' },
    none: { label: 'Crisp reps', detail: 'Power / anti-rotation work: crisp reps, not to failure.' }
  },
  // First logged workout: the trainer session from 2026-12-08 (IMG_8832).
  // GUESS: assisted pull-up set 3 assistance read as 96.25 lb (could be 92.25). Edit here or in History.
  seedSessions: [
    {
      id: 'seed-2026-12-08-trainer', date: '2026-12-08', dayId: 'B',
      start: '2026-12-08T17:00:00', end: '2026-12-08T18:00:00', notes: 'Trainer session',
      sets: [
        { ex: 'assisted_pullup', w: 87.5, r: 8, rir: 2 },
        { ex: 'assisted_pullup', w: 87.5, r: 7, rir: 2 },
        { ex: 'assisted_pullup', w: 96.25, r: 8.5, rir: 0 },
        { ex: 'rear_delt', w: 2.5, r: 12, rir: 1 },
        { ex: 'rear_delt', w: 4, r: 13, rir: 1 },
        { ex: 'rear_delt', w: 4, r: 12, rir: 0 },
        { ex: 'machine_row', w: 30, r: 8, rir: 2 },
        { ex: 'machine_row', w: 30, r: 9, rir: 2 },
        { ex: 'machine_row', w: 30, r: 11, rir: 0 },
        { ex: 'bayesian_curl', w: 5, r: 10, rir: 1 },
        { ex: 'bayesian_curl', w: 7.5, r: 9, rir: 1 },
        { ex: 'bayesian_curl', w: 5, r: 15, rir: 0, drop: true },
        { ex: 'hammer_preacher', w: 5, r: 10, rir: 1 },
        { ex: 'hammer_preacher', w: 7.5, r: 11, rir: 1 },
        { ex: 'hammer_preacher', w: 7.5, r: 11, rir: 0 }
      ]
    }
  ]
};
