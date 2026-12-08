// How-to guides shown in the "How to do it" dropdown on each exercise.
// Keyed by exercise id (same ids as program.js). Edit freely.
//   setup:  how to get into position
//   steps:  how to do one rep
//   avoid:  common mistakes
//   alt:    what to use if the machine is taken (optional)
window.GUIDES = {
  warmup: {
    steps: [
      'Thoracic open-books: lie on your side, knees bent to 90°, arms straight out in front. Sweep the top arm up and over to the other side, following your hand with your eyes. Keep your knees stacked. 8 per side.',
      '90/90 hip switches: sit with both knees bent to 90°, one leg in front and one to the side. Rotate both knees to the other side without using your hands if you can. 8 total.',
      'Band pull-aparts: hold a light band at shoulder height, arms straight. Pull it apart to your chest by squeezing your shoulder blades together. 15 reps.',
      'Cat-cow: on hands and knees, round your back up to the ceiling, then let it sag while you lift your chest. Move slowly with your breath. 8 reps.'
    ]
  },

  // ---------- Day A ----------
  bench: {
    setup: ['Lie with your eyes under the bar.', 'Squeeze your shoulder blades together and down, and keep them there.', 'Feet flat and planted; small arch in the lower back, butt stays on the bench.', 'Grip a bit wider than shoulders, wrists straight over elbows.'],
    steps: ['Unrack and hold the bar over your shoulders.', 'Lower it under control to your mid-chest (around the nipples), elbows about 45–70° from your body.', 'Touch lightly, then press up and slightly back toward your face.'],
    avoid: ['Bouncing the bar off your chest.', 'Elbows flared straight out to 90°.', 'Butt lifting off the bench.', 'Going to true failure with no spotter: stop 1 rep short or use the safety pins.']
  },
  incline_db: {
    setup: ['Set the bench to about 30° (the first or second notch).', 'Sit with the dumbbells on your thighs, then kick them up one at a time as you lie back.', 'Shoulder blades pinned back and down, feet flat.'],
    steps: ['Start with the dumbbells over your upper chest, palms forward or slightly turned in.', 'Lower slowly until you feel a stretch across your chest, elbows slightly below the bench.', 'Press up and slightly in, without clanking the weights together.'],
    avoid: ['Bench set too steep (that turns it into a shoulder press).', 'Rushing the bottom of the rep.', 'Letting shoulders roll forward at the top.'],
    alt: 'Incline machine press or incline Smith press.'
  },
  pec_deck: {
    setup: ['Seat height so the handles are at chest level.', 'Back flat against the pad, chest up.', 'Slight bend in the elbows, and keep that bend fixed.'],
    steps: ['Start with arms open wide, feeling the stretch.', 'Bring the handles together in a hugging arc.', 'Squeeze your chest for 1 second, then open slowly back to the stretch.'],
    avoid: ['Turning it into a press by bending and straightening the elbows.', 'Shoulders shrugging up.', 'Letting the weight stack slam.'],
    alt: 'Cable fly (mid height) or dumbbell fly.'
  },
  db_shoulder: {
    setup: ['Bench upright (90° or one notch back).', 'Dumbbells at shoulder height, palms forward or slightly in.', 'Ribs down, back against the pad.'],
    steps: ['Press up until your arms are nearly straight over your head.', 'Lower under control back to about ear or chin height.'],
    avoid: ['Arching the lower back to push the weight up.', 'Clanking the dumbbells together at the top.', 'Cutting the range short.'],
    alt: 'Machine shoulder press.'
  },
  lateral: {
    setup: ['Set the cable pulley to the lowest notch with a single handle.', 'Stand side-on to the machine and hold the handle with the far hand, cable across the front of your body.', 'Slight lean away from the machine, holding on with the other hand.'],
    steps: ['Raise your arm out to the side, leading with your elbow.', 'Stop at shoulder height.', 'Lower slowly. Do all reps, then switch arms.'],
    avoid: ['Swinging or shrugging the weight up.', 'Raising above shoulder height.', 'Bending and straightening the elbow during the rep.'],
    alt: 'Dumbbell lateral raise.'
  },
  pushdown: {
    setup: ['Rope attachment on a high pulley.', 'Stand close, slight forward lean, elbows tucked at your sides.'],
    steps: ['Push the rope down until your arms are straight.', 'At the bottom, pull the rope ends apart to the sides of your thighs.', 'Let it come back up until your forearms are just above parallel. Elbows stay put.'],
    avoid: ['Elbows drifting forward or flaring out.', 'Leaning your bodyweight onto the rope.'],
    alt: 'Straight-bar or V-bar pushdown.'
  },

  // ---------- Day B ----------
  assisted_pullup: {
    setup: ['Set the assistance weight. More weight = more help = easier.', 'Kneel or stand on the pad, then grab the handles. Neutral (palms facing) or overhand grip, about shoulder width.'],
    steps: ['Start from a dead hang with arms straight.', 'Pull your shoulder blades down first, then pull your chest toward the bar.', 'Get your chin over the bar, then lower all the way down slowly.'],
    avoid: ['Half reps that never reach a straight arm.', 'Kicking or swinging.', 'Shrugging shoulders up to your ears.'],
    alt: 'Lat pulldown, or a band-assisted pull-up.'
  },
  machine_row: {
    setup: ['Adjust the seat so the handles are at lower-chest height.', 'Chest firmly on the pad.'],
    steps: ['Pull the handles toward your lower ribs, driving your elbows back.', 'Squeeze your shoulder blades together for a moment.', 'Let your arms stretch forward fully, allowing the shoulder blades to spread.'],
    avoid: ['Lifting your chest off the pad to yank the weight.', 'Shrugging.', 'Short, choppy reps.'],
    alt: 'Seated cable row or chest-supported dumbbell row.'
  },
  lat_pulldown: {
    setup: ['Neutral-grip (palms facing) handle on the high pulley.', 'Thighs snug under the pads, slight lean back.'],
    steps: ['Start with arms straight and a stretch in your lats.', 'Pull the handle to your upper chest, driving your elbows down toward your hips.', 'Control it back up to a full stretch.'],
    avoid: ['Leaning far back and rowing it.', 'Pulling with your biceps instead of your elbows.', 'Letting the weight yank you up.'],
    alt: 'Wide-grip pulldown or assisted pull-up.'
  },
  rear_delt: {
    setup: ['Reverse pec deck: face the pad, handles set so your arms start in front of you.', 'Chest on the pad, slight bend in the elbows.'],
    steps: ['Sweep your arms out and back in a wide arc.', 'Stop when your arms are in line with your body. Pause briefly.', 'Return slowly.'],
    avoid: ['Squeezing your shoulder blades hard (keep the work in the back of the shoulders).', 'Using momentum.', 'Going too heavy: small weights are normal here.'],
    alt: 'Bent-over dumbbell rear delt fly or cable reverse fly.'
  },
  bayesian_curl: {
    setup: ['Single handle on a low pulley.', 'Face away from the machine and step forward so the cable pulls your arm behind your body.', 'Staggered stance for balance.'],
    steps: ['Start with your arm hanging behind your torso, feeling a stretch in the biceps.', 'Curl up without letting your elbow swing forward much.', 'Lower slowly back to the stretch. Do all reps, then switch arms.', 'Last set is a drop set: after your working set, lower the weight about 30% and keep going.'],
    avoid: ['Elbow drifting way forward.', 'Rocking the body.'],
    alt: 'Incline dumbbell curl.'
  },
  hammer_preacher: {
    setup: ['Preacher bench with the pad under your armpits.', 'Dumbbell or handle with palms facing each other (hammer grip).'],
    steps: ['Start with your arm almost straight.', 'Curl up, keeping your upper arm flat on the pad.', 'Lower slowly to a full stretch.'],
    avoid: ['Lifting your elbow off the pad.', 'Dropping fast at the bottom (hard on the elbow).', 'Swinging.'],
    alt: 'Standing hammer curl or cable rope curl.'
  },
  knee_raise: {
    setup: ['Hang from a pull-up bar, or use the captain\'s chair with forearms on the pads.'],
    steps: ['Raise your knees toward your chest.', 'At the top, curl your pelvis up so your lower back rounds. That is the ab part.', 'Lower slowly without swinging.'],
    avoid: ['Swinging to build momentum.', 'Lifting the knees only to hip height without curling the pelvis.'],
    alt: 'Lying reverse crunch.'
  },

  // ---------- Day C ----------
  hack_squat: {
    setup: ['Hack squat: shoulders under the pads, back flat. Leg press: back and hips flat on the seat.', 'Feet shoulder width, mid-platform, toes slightly out.'],
    steps: ['Release the safeties.', 'Lower under control as deep as you can while your lower back stays on the pad.', 'Drive up through your whole foot. Stop just short of locking your knees.'],
    avoid: ['Lower back or hips peeling off the pad at the bottom.', 'Knees caving in.', 'Locking your knees hard at the top.']
  },
  rdl: {
    setup: ['Hold a barbell (or dumbbells) at your thighs, hands just outside your legs.', 'Feet hip width, slight bend in the knees.'],
    steps: ['Push your hips back like you\'re closing a car door with your butt.', 'Let the bar slide down your thighs, back flat, until you feel a strong hamstring stretch (usually just below the knee).', 'Drive your hips forward to stand tall.'],
    avoid: ['Rounding your back.', 'Squatting it down by bending the knees a lot.', 'Bar drifting away from your legs.'],
    alt: 'Dumbbell RDL.'
  },
  split_squat: {
    setup: ['Stand about two steps in front of a bench, facing away.', 'Rest the top of your back foot on the bench.', 'Hold dumbbells at your sides (weight is per hand).'],
    steps: ['Lower straight down until your back knee nearly touches the floor.', 'Front shin can lean slightly forward; torso slightly forward too.', 'Push up through the front heel. Do all reps, then switch legs.'],
    avoid: ['Front foot too close to the bench.', 'Front knee caving inward.', 'Pushing off the back foot.'],
    alt: 'Reverse lunge or split squat with both feet on the floor.'
  },
  hip_thrust: {
    setup: ['Sit with your upper back against a bench, bar over your hips (use a pad).', 'Feet flat, about hip width, so your shins are vertical at the top.'],
    steps: ['Tuck your chin, then drive through your heels to lift your hips.', 'At the top, squeeze your glutes hard with your body in a straight line from shoulders to knees.', 'Lower under control.'],
    avoid: ['Arching your lower back at the top instead of squeezing your glutes.', 'Feet too far forward (hamstrings take over) or too close (quads take over).'],
    alt: 'Hip thrust machine or glute bridge.'
  },
  leg_curl: {
    setup: ['Line your knees up with the machine\'s pivot point.', 'Pad just above your heels; lap pad snug on your thighs.'],
    steps: ['Curl your heels down and back as far as you can.', 'Pause briefly.', 'Return slowly, taking about 3 seconds.'],
    avoid: ['Hips lifting off the seat.', 'Letting the weight snap back up.'],
    alt: 'Lying leg curl.'
  },
  woodchop: {
    setup: ['Cable pulley at the top, single handle.', 'Stand side-on, feet wider than shoulders, a step away from the machine.', 'Hold the handle with both hands above the near shoulder.'],
    steps: ['Pull the handle down and across your body toward the opposite hip.', 'Turn from your hips and let your back foot pivot, like a golf downswing. Arms stay fairly straight.', 'Return with control. Do all reps, then switch sides.', 'Superset: go straight into Pallof press, then rest.'],
    avoid: ['Twisting only from the lower back.', 'Pulling with the arms.', 'Going heavy: speed and control matter more.']
  },
  pallof: {
    setup: ['Cable at chest height, single handle.', 'Stand side-on, feet shoulder width, a step or two from the machine so the cable has tension.', 'Hold the handle with both hands at your chest.'],
    steps: ['Press the handle straight out in front of your chest.', 'Hold 1–2 seconds while resisting the pull back toward the machine. Hips and shoulders stay square.', 'Bring it back to your chest. Do all reps, then switch sides.'],
    avoid: ['Letting your torso turn toward the machine.', 'Holding your breath. Breathe steadily.'],
    alt: 'Resistance band anchored to a post.'
  },

  // ---------- Day D ----------
  medball_throw: {
    setup: ['Stand side-on to a solid wall, about 1–2 m away, in your golf stance.', 'Hold a 4–8 lb med ball at your back hip.'],
    steps: ['Load into your back hip.', 'Turn your hips first, then torso, then arms, and throw the ball hard into the wall.', 'Catch it (or let it drop), reset, repeat. Do all reps, then switch sides.'],
    avoid: ['Throwing with the arms only.', 'Using a ball so heavy that you get slow. Every rep should be explosive.', 'Continuing when you\'re tired: power work is about quality.']
  },
  incline_press: {
    setup: ['Bench at about 30°, eyes under the bar.', 'Shoulder blades pinned back and down, feet planted.', 'Grip a bit wider than shoulders.'],
    steps: ['Unrack (or twist the Smith hooks off).', 'Lower to your upper chest, just below the collarbone.', 'Press straight up.'],
    avoid: ['Bench too steep.', 'Bouncing off the chest.', 'No spotter? Set the Smith or rack safeties and stop 1 rep short of failure.']
  },
  chest_press: {
    setup: ['Seat height so the handles are at mid-chest.', 'Back flat on the pad, shoulder blades pulled back.'],
    steps: ['Press the handles forward until your arms are nearly straight.', 'Return slowly until you feel a stretch in your chest.'],
    avoid: ['Shoulders rolling forward at the end of the press.', 'Short range of motion.'],
    alt: 'Dumbbell flat press.'
  },
  sa_row: {
    setup: ['Single handle on a cable at chest height (or a seated row with one handle).', 'Staggered stance, opposite foot forward.'],
    steps: ['Start with your arm reaching forward and your torso turned toward the machine.', 'Row the handle to your side, rotating your torso open as you pull.', 'Reach back forward with control. Do all reps, then switch arms.'],
    avoid: ['Turning it into a jerky twist. The rotation should be smooth.', 'Shrugging.']
  },
  cable_fly_lh: {
    setup: ['Both pulleys at the lowest setting, single handles.', 'Stand in the middle, a step forward, slight forward lean.'],
    steps: ['Start with hands low and slightly behind your hips, elbows slightly bent.', 'Sweep the handles up and together to about chin height.', 'Squeeze your upper chest, then lower slowly.'],
    avoid: ['Bending and straightening the elbows (that makes it a press).', 'Shrugging up at the top.'],
    alt: 'Incline dumbbell fly.'
  },
  face_pull: {
    setup: ['Rope on a pulley at about face height.', 'Grip with thumbs pointing back toward you.', 'Step back until your arms are straight.'],
    steps: ['Pull the rope toward your forehead, splitting the ends apart.', 'Finish with your hands beside your ears and knuckles pointing up, like a "double biceps" pose.', 'Return slowly.'],
    avoid: ['Leaning back to pull.', 'Pulling to your chest instead of your face.']
  },
  cable_crunch: {
    setup: ['Rope on a high pulley.', 'Kneel facing the machine and hold the rope beside your head.', 'Hips stay high, over your knees.'],
    steps: ['Crunch down by curling your spine, bringing your ribs toward your hips.', 'Elbows head toward your thighs.', 'Return slowly to the stretch.'],
    avoid: ['Sitting back on your heels (that\'s a hip hinge, not a crunch).', 'Pulling with your arms.']
  }
};

// Start / finish photos from free-exercise-db (public domain, github.com/yuhonas/free-exercise-db).
// Files live in images/guides/<id>-0.jpg (start) and <id>-1.jpg (finish).
// The note explains where the photo is a close variation rather than the exact exercise.
window.GUIDE_PHOTOS = {
  bench: '', incline_db: '', pec_deck: '', db_shoulder: '',
  lateral: 'Photo shows the seated version. Standing works the same way.',
  pushdown: '',
  assisted_pullup: 'Photo shows a band-assisted pull-up. The machine version moves the same way.',
  machine_row: '', lat_pulldown: '', rear_delt: '',
  bayesian_curl: 'Photo shows a regular cable curl. For the Bayesian version, face away from the machine so your arm starts behind you.',
  hammer_preacher: 'Photo shows a machine preacher curl. Use a hammer (palms facing in) grip.',
  knee_raise: 'Photo shows straight legs. Bend your knees for this version.',
  hack_squat: '', rdl: '',
  split_squat: 'Photo shows the back foot on the floor. For the Bulgarian version, rest it on a bench behind you.',
  hip_thrust: '', leg_curl: '', woodchop: '', pallof: '',
  incline_press: '', chest_press: '',
  sa_row: 'Photo shows a seated one-arm row. Let your torso rotate as you pull.',
  cable_fly_lh: '', face_pull: '', cable_crunch: '',
  warmup: { files: ['warmup_band-0', 'warmup_band-1', 'warmup_cat-0', 'warmup_cat-1'], labels: ['Band pull-apart: start', 'Band pull-apart: finish', 'Cat-cow: cat', 'Cat-cow: cow'], note: '' }
};
