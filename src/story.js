// Characters, jobs, chapters, lines, endings. What a single mission draws from all this is decided in plan.js
export const ROLES = ['mateo', 'case', 'joe', 'speed', 'kreek'];
// A name is a character: body, voice, temper. The same key is also a job. In the mode "You are Joe" the jobs are dealt at random
export const INFO = { // ability: name, what it does, cooldown, icon
  mateo: { name: 'Mateo O. Algo', short: 'Mateo', job: 'Mission specialist', color: '#f2b84b', goal: 'Get the photographs home', ab: [['Flash', 'Stuns Keys, exposes copies', 5, 'flash'], ['Give camera', 'Hand it to the commander', 1, 'give']] },
  case: { name: 'CaseOh', short: 'Case', job: 'Commander', color: '#6fb7ff', goal: 'Bring all five home', ab: [['Winch', 'Pull a crewmate or a Key', 11, 'winch'], ['Gatling', 'Hold to fire', 0, 'gun']] },
  joe: { name: 'Joe Bartolozzi', short: 'Joe', job: 'Science officer', color: '#ef6a60', goal: 'Bring a living Key home in secret', ab: [['Loop cameras', 'Blinds the cameras, 35 s', 40, 'loop'], ['Call Keys', 'Sends Keys to a room', 25, 'call'], ['Fake voice', 'Fakes a call for help', 30, 'voice'], ['Capture', 'Traps a Key in a case', 6, 'capture']] },
  speed: { name: 'IShowSpeed', short: 'Speed', job: 'Flight engineer', color: '#7de07a', goal: 'Escape with the clamp relay fixed', ab: [['Cameras', 'Watch the ship', 0, 'cams'], ['Seal vent', 'Closes a vent, 45 s', 9, 'vent'], ['Lock door', 'Locks a door, 20 s', 9, 'lock']] },
  kreek: { name: 'KreekCraft', short: 'Kreek', job: 'Pilot', color: '#b78cff', goal: 'Fly the crew out', ab: [['Verify call', 'Checks the last radio call', 10, 'verify'], ['Decoy', 'Throws a noise maker', 18, 'decoy']] },
};
export const MODES = { classic: ['Classic', 'Everyone has their own job. Joe is Joe'], joe: ['You are Joe', 'Jobs are dealt at random. One of you is the traitor, and only they know'] };
export const PHASES = [
  { id: 'launch', date: 'March 23, 2011', title: 'Launch', sub: 'Cape Canaveral, 03:14 UTC', max: 170, spawn: 'hub' },
  { id: 'arrival', date: 'March 26, 2011', title: 'Arrival', sub: 'Jupiter, after 72 hours', max: 200, spawn: 'bridge' },
  { id: 'hull', date: 'August 24, 2011', title: 'Spacewalk', sub: 'Outer hull', max: 170, spawn: 'hull', o2: 1 },
  { id: 'callisto', date: 'August 27, 2011', title: 'First contact', sub: 'Callisto', max: 190, spawn: 'callisto', o2: 1 },
  { id: 'breach', date: 'August 29, 2011', title: 'The hatch', sub: 'Aboard Odyssey 9', max: 200, spawn: 'quarters', clock: [7 * 3600 + 13 * 60, 5.1] },
  { id: 'tape', date: 'August 29, 2011', title: 'Recording', sub: '07:30:00', max: 30, clock: [7 * 3600 + 30 * 60, 1.3] },
  { id: 'evac', date: 'August 29, 2011', title: 'Evacuation', sub: 'Six minutes', max: 360, clock: [7 * 3600 + 30 * 60 + 39, 1] },
];
// Some missions spend the 24th inside, on watch, instead of on the hull
export const WATCH = { id: 'watch', date: 'August 24, 2011', title: 'Night watch', sub: 'Five months out', max: 170, spawn: 'quarters', dark: .5 };

// ---- the work. Every job has chains of small tasks per chapter; a mission draws a few of them.
// A step: station, text, kind, seconds, extras. Extras: shot (what the photo is of), take / drop (carry a box), hunt (no marker, only warmer and colder), say (said out loud when it is done), secret, fx
export const WORK = {
  launch: {
    case: [[['winch', 'Test the winch', 'timing', 5]], [['o2b', 'Pressurise oxygen B', 'pump', 5]], [['crates', 'Count the crates', 'sort', 5, { say: 'One more than on the list.' }]], [['clamps', 'Test the pod clamps', 'steady', 5, { say: 'Both pods answer.' }]], [['table', 'Pick up the loose box', 'hold', 2, { take: 1 }], ['crates', 'Strap it down in Cargo', 'hold', 3, { drop: 1 }]], [['medcab', 'Check the medical kit', 'sort', 4], ['bed', 'Strap down the stretcher', 'steady', 4]]],
    joe: [[['sample', 'Count the specimen cases', 'sort', 5]], [['clamps', 'Get clamp access', 'seq', 5]], [['navcomp', 'Open the science channel', 'tune', 5]], [['hubpanel', 'Read the power log', 'hold', 4, { say: 'Somebody has something plugged in.' }]], [['holo', 'Load the survey of Callisto', 'wires', 5]], [['medcab', 'Take the sample labels', 'hold', 2, { take: 1 }], ['sample', 'Label the cases', 'sort', 4, { drop: 1 }]]],
    mateo: [[['locker', 'Get your camera', 'hold', 2], ['window', 'Take a test photo', 'photo', 3, { shot: 'earth' }]], [['locker', 'Unpack the calibration gear', 'wires', 5]], [['bunk', 'Hang up the drawing from home', 'hold', 3, { say: 'My dad kept it. I was six.' }]], [['table', 'Photograph somebody at work', 'photo', 3, { shot: 'crew' }]], [['tripod', 'Level the tripod', 'steady', 4]], [['locker', 'Find the knocking', 'hold', 3, { hunt: 1, fx: 'locker' }]]],
    speed: [[['cams', 'Boot the cameras', 'seq', 5]], [['reactor', 'Start the reactor', 'timing', 6]], [['breaker', 'Wire the spare breaker', 'wires', 5]], [['tanks', 'Bleed the lines', 'pump', 5]], [['relay', 'Test the release relay', 'steady', 5, { say: 'The relay sticks. It still works.' }]], [['coolant', 'Find the leak', 'hold', 3, { hunt: 1 }], ['coolant', 'Close the leak', 'timing', 4]]],
    kreek: [[['radio', 'Tune the radio', 'tune', 5]], [['navcomp', 'Load the course', 'seq', 6]], [['pilot', 'Trim the controls', 'steady', 5]], [['uplink', 'Link up with Houston', 'wires', 5]], [['holo', 'Check the route', 'sort', 5, { say: 'Seventy two hours. That should take six years.' }]], [['bunk', 'Get the flight manual', 'hold', 2, { take: 1 }], ['pilot', 'Put it by your seat', 'hold', 2, { drop: 1 }]]],
  },
  arrival: {
    case: [[['o2a', 'Pressurise oxygen A', 'pump', 5]], [['hubpanel', 'Heat dinner', 'timing', 5]], [['crates', 'Get the good food', 'hold', 2, { take: 1 }], ['table', 'Set the table', 'sort', 4, { drop: 1 }]], [['lever', 'Oil the manual latch', 'steady', 5, { say: 'You can only work this one from outside the pod.' }]], [['bed', 'Medical check', 'hold', 4]], [['stow', 'Clear out the pod', 'hold', 4]]],
    joe: [[['sample', 'Hide the empty case', 'hold', 4, { secret: 1 }]], [['relay', 'Study the release relay', 'hold', 5, { secret: 1 }]], [['navcomp', 'Scan for life under the ice', 'tune', 6]], [['holo', 'Map the surface of Callisto', 'wires', 5]], [['uplink', 'Send the cover story', 'seq', 5, { say: 'As far as anyone knows, this is a survey.' }]], [['airlock', 'Learn the hatch code', 'seq', 5, { secret: 1 }]]],
    mateo: [[['window', 'Photograph Jupiter for your father', 'photo', 3, { shot: 'jupiter', say: 'There it is. Just like I promised him.' }]], [['bunk', 'Write to your father', 'hold', 5]], [['hubpanel', 'Photograph the crew', 'photo', 3, { shot: 'crew' }]], [['locker', 'Change the film', 'steady', 4]], [['reactor', 'Photograph the reactor', 'photo', 3, { shot: 'reactor' }]]],
    speed: [[['coolant', 'Vent the coolant', 'timing', 5]], [['breaker', 'Reset the breakers', 'seq', 5]], [['fuel', 'Check what the burn cost us', 'pump', 5, { say: 'The engine did something I did not tell it to do.' }]], [['cams', 'Clean up the camera feed', 'tune', 5]], [['crates', 'Get a spare battery', 'hold', 2, { take: 1 }], ['reactor', 'Install the battery', 'wires', 5, { drop: 1, say: 'GUBBY. Never heard of them.' }]]],
    kreek: [[['pilot', 'Fly the approach', 'steady', 6]], [['radio', 'Tell Houston we made it', 'tune', 5]], [['uplink', 'Point the uplink home', 'wires', 5]], [['navcomp', 'Hold the orbit', 'timing', 5]], [['holo', 'Name the moons', 'sort', 4, { say: 'Io, Europa, Ganymede, Callisto.' }]]],
  },
  hull: {
    case: [[['h_crate', 'Winch in the crate', 'timing', 6], ['h_crate', 'Tie it down', 'hold', 4]], [['h_hatch', 'Check the outer hatch', 'steady', 5, { say: 'There is a handprint in the frost. Too big.' }]], [['h_vent', 'Clear the vent cover', 'pump', 5]], [['h_lock', 'Get a repair plate', 'hold', 2, { take: 1 }], ['h_pipe', 'Bolt the plate on', 'timing', 5, { drop: 1 }]]],
    joe: [[['h_dish', 'Listen to the ice', 'tune', 6]], [['h_mast', 'Read the probe over Europa', 'wires', 5, { say: 'Separate shapes. They all turn at the same moment.' }]], [['h_hatch', 'Measure the outer hatch', 'hold', 5, { secret: 1 }]], [['h_edge', 'Collect dust', 'pump', 4]]],
    mateo: [[['h_edge', 'Photograph Europa', 'photo', 3, { shot: 'europa' }]], [['h_pipe', 'Photograph the scratches', 'photo', 3, { shot: 'scratches', fx: 'knock' }]], [['h_mast', 'Photograph somebody outside', 'photo', 3, { shot: 'crew' }]], [['h_vent', 'Find what is tapping', 'hold', 3, { hunt: 1, fx: 'knock', say: 'It stops when I stop.' }]], [['h_dish', 'Photograph the dish', 'photo', 3, { shot: 'dish' }]]],
    speed: [[['h_panel', 'Reconnect solar power', 'wires', 6]], [['h_pipe', 'Seal the coolant line', 'timing', 5]], [['h_mast', 'Restart the mast', 'seq', 5]], [['h_vent', 'Open the heat vent', 'pump', 5]], [['h_crate', 'Take a cable', 'hold', 2, { take: 1 }], ['h_panel', 'Run the cable', 'steady', 5, { drop: 1 }]]],
    kreek: [[['h_dish', 'Align the dish', 'steady', 6]], [['h_edge', 'Track Europa', 'tune', 5, { say: 'Something is moving under the ice. I am logging it.' }]], [['h_mast', 'Fix the antenna', 'wires', 5]], [['h_panel', 'Read the star tracker', 'sort', 4]]],
  },
  watch: {
    case: [[['airlock', 'Check the hatch', 'steady', 4, { say: 'Closed. I checked it twice.' }]], [['medcab', 'Sort the medicine', 'sort', 4]], [['stow', 'Check the pods', 'hold', 4]], [['gun', 'Lock up the Gatling', 'seq', 5]], [['crates', 'Move the last food', 'hold', 2, { take: 1 }], ['hubpanel', 'Fill the galley', 'hold', 3, { drop: 1 }]]],
    joe: [[['navcomp', 'Listen to the ice', 'tune', 6]], [['holo', 'Read the probe over Europa', 'wires', 5, { say: 'Separate shapes. They all turn at the same moment.' }]], [['airlock', 'Practise the hatch code', 'seq', 4, { secret: 1 }]], [['sample', 'Count the cases again', 'sort', 4]]],
    mateo: [[['window', 'Photograph Jupiter at night', 'photo', 3, { shot: 'jupiter' }]], [['bunk', 'Photograph whoever is awake', 'photo', 3, { shot: 'crew' }]], [['table', 'Find the humming', 'hold', 3, { hunt: 1, say: 'It was in here. I am sure of it.' }]], [['locker', 'Look at the school photo', 'hold', 4, { say: 'I wore that cardboard helmet for a week.' }]], [['reactor', 'Photograph the reactor', 'photo', 3, { shot: 'reactor' }]]],
    speed: [[['cams', 'Watch the night cameras', 'steady', 6, { say: 'Camera six moved. Cameras do not move.' }]], [['breaker', 'Find the dead breaker', 'wires', 5]], [['coolant', 'Find the dripping', 'hold', 3, { hunt: 1 }]], [['tanks', 'Bleed the lines', 'pump', 5]]],
    kreek: [[['radio', 'Log the movement under the ice', 'tune', 6, { say: 'It is not drifting. It is swimming.' }]], [['pilot', 'Correct the orbit', 'steady', 5]], [['uplink', 'Send the log to Houston', 'seq', 5]], [['holo', 'Plot the shapes', 'sort', 4]]],
  },
  callisto: {
    case: [[['e_drill', 'Start the drill', 'timing', 6]], [['e_flag', 'Set up the safety line', 'steady', 5]], [['e_lander', 'Unload the medical box', 'hold', 2, { take: 1 }], ['e_beacon', 'Leave it at the beacon', 'hold', 2, { drop: 1 }]], [['e_crater', 'Check the edge of the crater', 'hold', 4, { say: 'The walls are smooth. Somebody cut this.' }]]],
    joe: [[['e_drill', 'Collect the core', 'pump', 5]], [['e_vent', 'Measure the vent', 'tune', 5, { say: 'It breathes. In, and out.' }]], [['e_wreck', 'Copy the numbers off the wreck', 'sort', 5, { secret: 1 }]], [['e_scan', 'Match the signal', 'wires', 5]]],
    mateo: [[['e_ridge', 'Photograph the ridge', 'photo', 3, { shot: 'ridge' }]], [['e_wreck', 'Photograph the old capsule', 'photo', 3, { shot: 'wreck', say: 'It says NKSA. That is not us.' }]], [['e_vent', 'Photograph the vent', 'photo', 3, { shot: 'vent' }]], [['e_beacon', 'Photograph the tracks', 'photo', 3, { shot: 'tracks' }]], [['e_flag', 'Photograph the crew on the ice', 'photo', 3, { shot: 'crew' }]]],
    speed: [[['e_scan', 'Run the radar', 'seq', 6]], [['e_crater', 'Plant a sensor', 'pump', 4]], [['e_lander', 'Keep the engine warm', 'timing', 5]], [['e_drill', 'Free the drill', 'steady', 5, { say: 'It did not get stuck. It got held.' }]]],
    kreek: [[['e_beacon', 'Place the beacon', 'tune', 6]], [['e_wreck', 'Read the flight plate', 'wires', 5, { say: 'The pilot has my name. I am not going to think about that.' }]], [['e_lander', 'Plot the way back', 'sort', 4]], [['e_ridge', 'Measure the ridge', 'steady', 5]]],
  },
  breach: {
    case: [[['medcab', 'Get medical supplies', 'hold', 3]], [['clamps', 'Arm the pod', 'seq', 5]], [['o2b', 'Top up oxygen B', 'pump', 5]], [['hubpanel', 'Wake everyone up', 'hold', 3, { say: 'Morning. Everyone answer me.' }]], [['stow', 'Load the first aid', 'sort', 4]]],
    joe: [[['bed', 'Act normal', 'hold', 4]], [['cams', 'Look who is awake', 'steady', 4]], [['holo', 'Plot where they will come from', 'wires', 5, { secret: 1 }]]],
    mateo: [[['locker', 'Pack the photographs', 'hold', 3]], [['tripod', 'Collect the film', 'steady', 4]], [['cams', 'Photograph the screen', 'photo', 3, { shot: 'screen' }]], [['bunk', 'Take down the drawing', 'hold', 3]], [['bed', 'Photograph the crew once more', 'photo', 3, { shot: 'crew' }]]],
    speed: [[['coolant', 'Check the coolant', 'timing', 5]], [['cams', 'Find out what crossed camera four', 'steady', 5, { say: 'That was not one of us.' }]], [['breaker', 'Find the short circuit', 'wires', 5]], [['reactor', 'Turn the reactor down', 'pump', 5]], [['fuel', 'Warm up the fuel line', 'timing', 5]]],
    kreek: [[['radio', 'Call Houston', 'tune', 6, { say: 'I can hear them. They cannot hear me.' }]], [['uplink', 'Repair the uplink', 'wires', 6]], [['navcomp', 'Save the way home', 'seq', 5]], [['pilot', 'Hold the ship steady', 'steady', 5]]],
  },
};
// Evacuation: the first three always, one of the others on top in most missions
export const EVAC = {
  x1: [['fuel', 'Fuel the craft', 'timing'], ['fuel', 'Pump fuel to the craft', 'pump'], ['tanks', 'Open the reserve tank', 'steady']], x2: [['navcomp', 'Send the course', 'seq'], ['pilot', 'Send the course from the bridge', 'steady'], ['uplink', 'Send the course by uplink', 'wires']], x3: [['clamps', 'Unlock the clamps', 'hold'], ['clamps', 'Force the clamps', 'wires']],
  x8: [['reactor', 'Keep the reactor alive', 'pump', 'speed'], ['breaker', 'Power the bay doors', 'wires', 'speed'], ['coolant', 'Stop the coolant fire', 'timing', 'case'], ['radio', 'Call Earth one last time', 'tune', 'kreek'], ['airlock', 'Shut the outer hatch', 'steady', 'case']],
};

// ---- scenes, one version per mission. ['*', event] makes something happen
const LOCKER = [[['joe', 'Mateo, your locker is drawing power.'], ['mateo', 'Calibration gear. It can stay on.'], ['joe', 'Low reading. Fine, carry on.']], [['joe', 'I have a power draw in Mateo\'s locker.'], ['mateo', 'That is the calibration kit.'], ['speed', 'We are going to Jupiter and we are checking lockers.']], [['joe', 'Six minutes in and something is already on that should be off. Locker two.'], ['mateo', 'Mine. Calibration gear.'], ['joe', 'Okay. I wrote it down.']]];
export const SCENES = {
  launch: [
    [['kreek', 'Houston, Odyssey 9. Five in their seats.'], ['jynxzi', 'Copy. For anyone listening, this is a satellite test.'], ['speed', 'A satellite with a kitchen.'], ['jynxzi', 'Ten seconds.'], ['*', 'liftoff']],
    [['case', 'Helmets. Belts. Anyone need to go, you should have gone.'], ['kreek', 'Houston, we are ready.'], ['jynxzi', 'You are go. Bring me something back.'], ['*', 'liftoff']],
    [['jynxzi', 'Odyssey 9, last chance to change your mind.'], ['case', 'You had that seat, Jynxzi.'], ['jynxzi', 'And I gave it up. Three, two, one.'], ['*', 'liftoff']],
  ].flatMap(a => LOCKER.map(b => [...a, ...b])),
  arrival: [
    [['case', 'Sit down, it is getting cold.'], ['speed', 'Three days. Nobody gets to Jupiter in three days.'], ['kreek', 'The engine did it by itself. I only steered.'], ['mateo', 'I told my dad I would bring him a picture of it. I was seven.'], ['joe', 'Then get closer. All of you. I will take this one.']],
    [['kreek', 'So what does everyone at home think we are doing?'], ['joe', 'A survey. No crew.'], ['speed', 'So officially I am not eating this.'], ['case', 'Officially you can also do the dishes.'], ['joe', 'Stand together for a second. I have the camera.']],
    [['mateo', 'He worked nights for a year to buy me a telescope.'], ['case', 'Your dad?'], ['mateo', 'We looked at Jupiter with it. It was this small.'], ['speed', 'It is not small now.'], ['joe', 'Get together. I will take the picture.']],
    [['speed', 'Remember the rocket we drew? The four of us?'], ['kreek', 'You wanted a pool in it.'], ['joe', 'I drew one too. I was in mine.'], ['case', 'You are in this one, Joe.'], ['joe', 'Yeah. Stand still, I will do the photo.']],
  ],
  hull: [
    [['kreek', 'There is movement under the ice on Europa. A lot of it.'], ['speed', 'Fish?'], ['kreek', 'Fish do not all turn at the same second.'], ['mateo', 'Something scratched the hull. From this side.'], ['case', 'Inside. We talk inside.']],
    [['mateo', 'Who was knocking on the hull just now?'], ['speed', 'Not me.'], ['case', 'Everyone is here. Count.'], ['joe', 'Maybe it was saying hello.'], ['kreek', 'Inside, please.']],
    [['case', 'Everyone back? I count five.'], ['kreek', 'The shapes under Europa stopped when we lit the dish.'], ['joe', 'They noticed us.'], ['speed', 'You sound happy about that.'], ['joe', 'I am a scientist. It is my job.']],
  ],
  watch: [
    [['kreek', 'Look at this. Under the ice, on Europa.'], ['speed', 'They turn together.'], ['case', 'How big?'], ['kreek', 'Bigger than us.'], ['joe', 'I would like to go down there.'], ['case', 'Callisto. Not Europa. That is the order.']],
    [['case', 'Who walked past my bunk?'], ['speed', 'I was on the cameras.'], ['mateo', 'I was asleep.'], ['kreek', 'Something touched the hull at three. I logged it.'], ['joe', 'The ship creaks. It is five months old.']],
    [['mateo', 'I keep hearing a hum. It moves.'], ['speed', 'Pipes.'], ['mateo', 'Pipes do not move.'], ['kreek', 'Europa gets loud at the same time. I checked.'], ['case', 'Then nobody is alone tonight.']],
  ],
  callisto: [
    [['speed', 'The radar sees no bottom.'], ['case', 'Nobody touches it.'], ['mateo', 'It looks like a keyhole.'], ['kreek', 'Europa went quiet. All of it, just now.'], ['joe', 'Take your picture, Mateo. Then give me a minute.']],
    [['case', 'Who builds a door on Callisto?'], ['kreek', 'Somebody with a key.'], ['speed', 'I want to go back to the ship.'], ['joe', 'One photo and one reading. Then we go.']],
    [['mateo', 'The frost is gone around it. It is warm.'], ['speed', 'Case, I do not like this. I am calling it.'], ['case', 'Two minutes.'], ['joe', 'That is all I need.']],
  ],
};
// Small talk between two or three people who happen to stand close. Each runs once per mission at most
export const CHATS = [
  [['speed', 'You sleep at all?'], ['kreek', 'With you talking to the cameras? No.']], [['case', 'How is the pod?'], ['speed', 'One seat short if the bottles are empty.'], ['case', 'Then fill the bottles.']], [['mateo', 'Say something for the camera.'], ['speed', 'Hi Mom.'], ['mateo', 'It is a photo camera.']],
  [['joe', 'Do you ever think they can hear us?'], ['mateo', 'Who?'], ['joe', 'Nobody. Doesn\'t matter.']], [['kreek', 'Left or right on that dish?'], ['speed', 'Left.'], ['kreek', 'It only goes right.'], ['speed', 'Then right.']], [['case', 'You ate?'], ['mateo', 'Twice.'], ['case', 'Good. Third time at six.']],
  [['speed', 'If you had to leave one thing here?'], ['case', 'You.'], ['speed', 'Serious question.'], ['case', 'Serious answer.']], [['joe', 'You let me in, in the end.'], ['case', 'You passed the tests. I had nothing to do with it.'], ['joe', 'Still.']], [['kreek', 'The old flight files stop in 1977.'], ['joe', 'What happened in 1977?'], ['kreek', 'That page is missing.']],
  [['mateo', 'My dad thinks I am in Houston.'], ['kreek', 'Everybody\'s dad thinks we are in Houston.']], [['speed', 'What is in your locker?'], ['mateo', 'Calibration gear.'], ['speed', 'That is what you said last time.']], [['case', 'Joe. You were up late.'], ['joe', 'Data.'], ['case', 'At four?'], ['joe', 'It does not sleep.']],
  [['kreek', 'The radio did it again.'], ['speed', 'Did what?'], ['kreek', 'Said good morning before I did.']], [['mateo', 'Hold still. The light is good.'], ['case', 'I am carrying something.'], ['mateo', 'That is what makes it good.']], [['joe', 'What would you ask them?'], ['speed', 'Who?'], ['joe', 'Anything that lives out here.'], ['speed', 'To stay there.']],
  [['speed', 'I fixed that screen yesterday.'], ['case', 'And?'], ['speed', 'It is showing yesterday.']], [['case', 'If I say pod, you go to the pod.'], ['mateo', 'And you?'], ['case', 'I count. Then I go.']], [['kreek', 'Three days here, five months around in circles.'], ['mateo', 'I like the circles.']],
  [['joe', 'I kept that drawing, you know.'], ['mateo', 'Which one?'], ['joe', 'The one with five people in it.']], [['speed', 'Do you hear a beep?'], ['case', 'No.'], ['speed', 'Good. Me neither.']], [['mateo', 'How many photos do I have left?'], ['kreek', 'How would I know?'], ['mateo', 'Nobody ever knows.']],
];
export const LINES = {
  start: { mateo: ['Let me get the camera first.', 'Somebody remind me to call my dad.', 'I packed twice and I still forgot something.', 'Does it smell like paint in here?'], case: ['Lists, please. Do your lists.', 'I will be in Cargo if you need me.', 'Slow is fine. Wrong is not.', 'Five seats, five people. I like that.'], joe: ['I have my own list.', 'I will be at the cases.', 'Don\'t wait for me.', 'Is the science channel on already?'], speed: ['Who touched my screens?', 'Engines are warm. I am warm. Let\'s go.', 'Give me two minutes back there.', 'Something is beeping and it is not me.'], kreek: ['Houston, radio check.', 'The course is in. I am checking it anyway.', 'I will be up front.', 'Everyone keep off the dish.'] },
  sight: { mateo: ['There is one in here.', 'By the door. Look.', 'It saw me.', 'I see one. I am backing up.', 'That shape. There.'], case: ['Contact. Get behind me.', 'One here. Stay close.', 'I see it. Nobody runs.', 'Eyes on one.'], joe: ['There. By the wall.', 'I see it. Keep your voice down.', 'It is looking for something.', 'Don\'t move so much.'], speed: ['Okay. Okay, there is one right there.', 'It is in here with me.', 'That is not a person.', 'Something just crossed the room.', 'I am looking straight at one.'], kreek: ['One at my position.', 'I have one in here.', 'Contact, close.', 'It came out of the vent.'] },
  flee: { mateo: ['I am going.', 'Out, out.', 'Not staying here.'], case: ['Falling back.', 'Other way.', 'Too close. Moving.'], joe: ['I am leaving.', 'Not like this.'], speed: ['I am not staying for this.', 'Moving, moving.', 'Wrong room.'], kreek: ['Getting out.', 'Changing rooms.', 'I am clear in a second.'] },
  help: { mateo: ['It has me.', 'Get it off me!', 'Somebody, please.'], case: ['It is on me!', 'Little help.', 'I can\'t reach the gun.'], joe: ['Get it off!', 'It knows me. Get it off.'], speed: ['It got my arm!', 'Somebody get in here!', 'I can\'t get it off!'], kreek: ['Mayday, it has me.', 'I need somebody here now.'] },
  down: { mateo: ['I can\'t feel my legs.', 'I am down. Don\'t all come.', 'I am on the floor.'], case: ['I am down. Keep working.', 'It got my leg.', 'I am hit. Finish it without me.'], joe: ['I need help.', 'They did this to me?', 'I am down.'], speed: ['I can\'t get up.', 'I am hurt. I am really hurt.', 'Don\'t leave me in here.'], kreek: ['Suit breach. I am down.', 'I am down. Course is still good.', 'I can\'t walk.'] },
  coming: { mateo: ['On my way.', 'Hold on, I am close.', 'Stay awake for me.'], case: ['I have you. Hold on.', 'Two rooms away.', 'Coming. Press on it.'], joe: ['On my way.', 'I am coming. Stay there.'], speed: ['Coming. Don\'t move.', 'I am running, I am running.', 'Talk to me, where are you?'], kreek: ['Copy. Moving to you.', 'I heard you. On my way.', 'Almost there.'] },
  sus: { mateo: ['{n}, what were you doing in there?', '{n}, it walked right past you.', 'Why doesn\'t it want {n}?'], case: ['{n}. Show me your hands.', '{n}, stay where I can see you.', 'They don\'t touch {n}. Did anyone notice?'], joe: ['You are wrong about me.', 'Ask {n} where they were.', '{n} is lying.'], speed: ['{n} was right next to it. Nothing happened.', 'I saw that on camera, {n}.', 'Nobody go anywhere with {n}.'], kreek: ['{n}, that is not what the log says.', 'They go around {n}.', '{n}, you opened something. What?'] },
  mimic: { mateo: ['That is not {n}.', 'Wrong eyes. That is not {n}.'], case: ['That is a copy of {n}.', 'Step away from {n}. That is not them.'], joe: ['It learned a face.', 'That one is not {n}.'], speed: ['There are two of {n}.', 'I just saw {n} somewhere else.'], kreek: ['Fake. {n} is not here.', 'That voice is right. Nothing else is.'] },
  board: { mateo: ['I am at the pod.', 'I have a seat. Who is missing?'], case: ['In the bay. Count off.', 'Pod is open. Come on.'], joe: ['I am in. Let\'s go.', 'Aboard.'], speed: ['I am in. Where is everybody?', 'Door is open, hurry up.'], kreek: ['In my seat. Waiting on you.', 'Engine is warm. Come on.'] },
  stay: { mateo: ['Give him the picture. I have the latch.', 'It only works from out here. Go.', 'Go on. I have it.'], case: ['I have the latch. Go.', 'Commander goes last. Go.'], joe: ['I opened it. I close it.', 'Go. I owe you that.'], speed: ['I have it. Don\'t look at me like that, go.', 'Somebody has to. Go.'], kreek: ['Computer flies it. I have the latch.', 'I will stay. The course is in.'] },
  film: { mateo: ['The film is still in my locker. Don\'t wait for me.', 'I left the pictures. I promised him.', 'One minute. I need that film.'] },
  ok: { mateo: ['Done.', 'That is that.', 'Got it.'], case: ['Done.', 'Next.', 'All good here.'], joe: ['Finished.', 'Done here.'], speed: ['Fixed.', 'It works. Don\'t ask how.', 'Done, next.'], kreek: ['Complete.', 'Done.', 'That is logged.'] },
  noise: { mateo: ['Did you hear that?', 'It is behind the wall.', 'Somebody said my name.'], case: ['Quiet a second.', 'Who is in the back?', 'That wasn\'t the engine.'], joe: ['It is the pipes.', 'Leave it.', 'I didn\'t hear anything.'], speed: ['What was that?', 'Tell me that was you.', 'The vents are never that loud.'], kreek: ['Nothing on sensors. I heard it too.', 'That came from aft.', 'Everybody stop for a second.'] },
  ack: { mateo: ['Okay.', 'Right behind you.'], case: ['Copy.', 'Will do.'], joe: ['Fine.', 'If you say so.'], speed: ['Got you.', 'On it.'], kreek: ['Copy that.', 'Understood.'] },
  refuse: { mateo: ['Not with you. Sorry.', 'I would rather not.'], case: ['No. I have people to count.', 'Not now.'], joe: ['I am busy.', 'No.'], speed: ['I am not going in there.', 'No chance.'], kreek: ['Negative.', 'Can\'t. Busy.'] },
  thanks: { mateo: ['Thank you. I mean it.', 'I thought that was it.'], case: ['Good work. Keep moving.', 'I owe you dinner.'], joe: ['You didn\'t have to do that.', 'Thanks.'], speed: ['I am good. I am good. Thank you.', 'I saw the light, man.'], kreek: ['Back up. Thanks.', 'Noted. Thank you.'] },
  lost: { mateo: ['{n} isn\'t answering.', 'We lost {n}.', '{n}? Please.'], case: ['{n} is gone. Keep moving.', 'That is one I won\'t get back.', 'We lost {n}. Stay together.'], joe: ['{n} wasn\'t supposed to die.', 'This isn\'t what they told me.'], speed: ['{n} is dead. {n} is actually dead.', 'I was just talking to {n}.'], kreek: ['{n} is off the radio. For good.', 'Houston, we lost {n}. If you can hear this.'] },
  guard: { mateo: ['Work. I will watch the door.', 'I am looking the other way for you.'], case: ['Keep working. I have the door.', 'I am right here.'], joe: ['I will stand here.', 'Go on. I am watching.'], speed: ['I have your back. Hurry though.', 'I watch, you work.'], kreek: ['Covering you.', 'Door is mine.'] },
  turned: { mateo: ['They were never talking to me.'], case: ['They lied to me. Get to the pod, all of you.'], joe: ['It was never a greeting. It is how they hunt. Get the gun.', 'They don\'t want me either. I am sorry. Run.', 'I thought they picked me. Mateo, they are saying your name now.'], speed: ['They are coming for me too. I thought we had a deal.'], kreek: ['I read it wrong. All of it.'] },
  copy: { live: ['I am fine. Which way?', 'Wait for me.', 'Is there a seat for me?', 'I am right behind you.', 'You don\'t have to count again.', 'I was here the whole time.', 'Why is everyone so quiet?', 'Where did the other one go?'], dead: ['I am still out here.', 'I got up. I am fine.', 'Keep the door open.', 'It doesn\'t hurt anymore.', 'You left without me.', 'I found another way around.'] },
  fake: { mateo: ['I am hurt. {r}.', 'Somebody come to {r}?'], case: ['Need hands in {r}.', '{r}. Now, please.'], joe: ['I am stuck in {r}.', 'Found something in {r}.'], speed: ['I am in {r}. Hurry.', '{r}, {r}, quick.'], kreek: ['Everyone to {r}.', 'I need a hand in {r}.'] },
};
// The cockpit recording, 07:30:00 to 07:30:39. Seconds on its own clock. Voices cut out, they do not say goodbye
export const TAPE = [[1, 'mateo', ['Help! The Keys are chasing me!']], [3.5, 'keys', ['Keis. Keis. Keis. O Algo.']], [7, 'mateo', ['No, it is not', 'They are right', 'Wait, I can']], [9, 'speed', ['What is that?', 'Hold on. What am I looking at?']], [11, 'joe', ['Speed? Speed!', 'Where are you? Speed?'], 'speed', ['Who is that?', 'Who is down there?']], [15, 'kreek', ['Was that a Gubby? Something is in the vents.', 'I think I saw a Gubby. The vents are moving.']], [19, 'speed', ['There is a guy, he looks like', 'It has a face, it has my']], [24, 'joe', ['Get the gun! Case, get the gun!'], 'case', ['Get the gun! Somebody get the gun!']], [25.5, 'case', ['I got a gun!']], [33, 'case', ['Reloading!']]];

// ---- decisions. One per slot each mission, the bill comes later. lean: how likely a bot is to choose the first option
export const SLOTS = { arrival: ['battery', 'locker'], outside: ['signal', 'plate'], callisto: ['core', 'hole'] };
export const VOTES = {
  battery: { q: 'One spare GUBBY battery. Where does it go?', o: [['light', 'Lights', 'The ship stays lit in the evacuation'], ['revive', 'Medbay', 'Heal twice as fast. The wounded hold on longer']], lean: { mateo: .6, case: .15, joe: .4, speed: .85, kreek: .55 } },
  locker: { q: 'Mateo\'s locker is still drawing power. Open it?', o: [['flash', 'Open it', 'Spare bulbs. The flash recharges twice as fast'], ['lock', 'Leave it', 'The power goes to the doors. Locks hold twice as long']], lean: { mateo: .1, case: .5, joe: .85, speed: .8, kreek: .5 } },
  signal: { q: 'Something moves under the ice of Europa. Do we send a signal?', o: [['radio', 'Send it', 'Earth gets our course early. More Keys come'], ['voice', 'Stay silent', 'Fewer Keys. We send the course ourselves']], lean: { mateo: .5, case: .2, joe: 1, speed: .25, kreek: .7 } },
  plate: { q: 'One hull plate left. What do we cover?', o: [['vent', 'The vents', 'Four vents stay shut for good'], ['rocket', 'The pod', 'The clamps come loose much faster']], lean: { mateo: .5, case: .3, joe: .05, speed: .75, kreek: .35 } },
  core: { q: 'The ice core is humming. Take it?', o: [['capture', 'Take it', 'It hums near Keys and copies. They find us sooner'], ['exit', 'Leave it', 'They need longer to find us']], lean: { mateo: .55, case: .35, joe: 1, speed: .3, kreek: .6 } },
  hole: { q: 'Speed wants everyone back on the ship. Now?', o: [['run', 'Go now', 'We get more sleep. Everyone runs longer'], ['map', 'One more scan', 'The map shows Keys in the evacuation']], lean: { mateo: .35, case: .7, joe: 0, speed: 1, kreek: .4 } },
};
const B = (id, st, text, call, kind, fail, x = {}) => ({ id: 'fault', k: id, st, text, call, kind, dur: 5, fail, ...x });
export const FAULTS = {
  arrival: [B('power', 'breaker', 'Reset the breakers', 'Power is out', 'wires', { text: 'The spare battery burned out', pick: ['battery', -1] }, { dark: .75 }), B('air', 'o2a', 'Stop the air leak', 'We are losing air', 'pump', { text: 'We got it late. Everyone is short of breath' }), B('heat', 'coolant', 'Cool the engine', 'The engine is running hot', 'timing', { text: 'The coolant line burst', dark: 1 })],
  hull: [B('dish', 'h_dish', 'Cut the dish off', 'The dish is sending by itself', 'timing', { text: 'It got an answer from us', pick: ['signal', 0] }), B('vent', 'h_vent', 'Close the heat vent', 'The heat vent is stuck open', 'pump', { text: 'We lost heat in two rooms' })],
  watch: [B('cams', 'cams', 'Restart the cameras', 'Every camera shows the same room', 'seq', { text: 'The cameras came back by themselves' }), B('hatch', 'airlock', 'Hold the hatch shut', 'The outer hatch is turning', 'steady', { text: 'It stopped by itself' })],
  callisto: [B('beacon', 'e_beacon', 'Restart the beacon', 'The beacon is gone from the radar', 'tune', { text: 'The lander found us without it' })],
  breach: [B('power', 'breaker', 'Reset the breakers', 'Power is out', 'wires', { text: 'Emergency power only' }, { dark: .7 }), B('radio', 'uplink', 'Clear the channel', 'The radio is chanting', 'tune', { text: 'It stopped when it was finished' })],
  cut: B('cut', 'breaker', 'Bring the lights back', 'Somebody cut the lights', 'wires', { text: 'Emergency power only' }, { dark: .8 }),
};
// What is different about them tonight. The crew finds out when the first ones show up
export const TWISTS = {
  hunter: 'One of them is much bigger', swarm: 'There are many of them, and they break easily', sound: 'They hunt by ear. Walk', dark: 'The light goes first tonight', faces: 'More than one of them has a face', locks: 'They know how our doors work', fast: 'They are in a hurry', vents: 'They never leave the vents for long',
};
export const INCIDENTS = { fire: 'Fire in {r}', gravity: 'Gravity is gone', lockdown: 'Doors are closing by themselves', static: 'Something is on our channel', surge: 'The lights are going' };
// Things to look at. Nobody has to
export const LOOKS = [
  [-9, 1.2, ['A school photo. One boy wears a cardboard helmet.', 'A letter. "Your telescope is still on the roof."']], [-3.1, 2, ['A drawing of a rocket with four boys in it.', 'The same drawing, folded small. A fifth boy has been added.']], [5.4, 9, ['A label: GUBBY Technologies, 1978.', 'The battery is warm. It is not connected.']], [-7.2, -21, ['Camera six shows this room. Nobody is in it.', 'Somebody wrote on the desk: do not look at four.']],
  [2.4, 42.6, ['Six specimen cases. The list says five.', 'One case is scratched on the inside.']], [-1.8, 33, ['A crate with no sender. It hums.', 'A dog collar. It says Whistle.']], [6, -3.2, ['Five mugs. One has no name on it.', 'A note: dishes, Speed. Signed, everyone.']], [3.2, -31, ['A card: Nicholas, this was your seat.', 'The log says 03:14. So does the clock.']],
  [244, -17, ['The plate says NKSA. The seat is empty and the belt is cut.', 'Scratches on the hatch, from the inside out.']], [221, -19.5, ['Frost falls back into the vent. All of it.', 'Under the hiss there are two voices.']], [118, 14.5, ['A glove print in the frost, on the outside.', 'A bolt is missing. The thread is clean.']],
];
export const ECHO = ['Open the door for me.', 'Come to Cargo. Alone.', 'Why did you stop walking?', 'Are the others asleep?', 'I can\'t find my face.', 'Say my name again.'];
// Old recordings. Two are hidden in every mission; the last one arrives after Case makes it home
export const FILES = [
  ['1965', 'Fragment', 'A man asks for help. The Keys are chasing him, he says. There is nothing before it and nothing after.'],
  ['December 16, 1977', 'Cordelia', 'A solo flight for the NKSA crashes on Cordelia, a moon of Uranus. Something knocks on the metal. Then it chants. The pilot is listed as Kreek.'],
  ['April 23, 1978', 'GUBBY battery', 'A flight around the Moon tests a battery by GUBBY Technologies. The parachute fails, the cabin burns, the recorder is lost. The pilot is listed as Kreek.'],
  ['October 3, 1980', 'Rings', 'After trouble near Neptune a damaged ship tries to use Saturn to get home. It hits the rings. The same voice again.'],
  ['1981', 'Ceres', 'An astronaut reports a shape like a key. Control asks who is calling. The answer is a chant.'],
  ['School photo', 'Cardboard helmet', 'Mateo wears a homemade helmet to school. The others laugh. His father helps him build a rocket and works extra hours for a telescope.'],
  ['Drawing', 'Full crew', 'Mateo, Case, Speed and Kreek draw their own crew. Joe asks to come. They tell him it is full. He keeps a drawing in which he goes with them.'],
  ['November 29, 2010', 'Selection', 'Jynxzi withdraws from the flight. On Case\'s advice he becomes the voice the crew will hear from Earth.'],
  ['March 23, 2011', 'Locker', 'Six minutes and fifteen seconds after launch Joe reads power in Mateo\'s locker. Eight seconds later Mateo says it is calibration gear. The flight continues.'],
  ['August 27, 2011', 'Science channel', 'At night something repeats Joe\'s name. He saves the recording and tells nobody. He thinks they chose him to speak for them.'],
  ['August 30, 2011', 'Rescue', 'The rescue flight fails on the pad. One family hears hospital, another hears training accident.'],
  ['September 9, 2011', 'Eleven days', 'The signal of the escape pod stops. It was the only position anyone had.'],
  ['2013', 'Callisto', 'A secret search goes to Callisto. What it reports back is one line: the door is open.'],
  ['2016', 'Recorder', 'A second party brings back the flight recorder. They turn around before they reach Mateo. The recording stays closed for ten years.'],
  ['2018', 'KREEK-1', 'A solo pilot named Kreek samples the air of Jupiter. A collision takes his steering. His navigation keeps telling him to turn.'],
  ['November 2026', 'The pod', 'After fifteen years the escape pod drifts back to Earth with its crew asleep. The rescue team counts the people, then the traces. The numbers do not match.'],
  ['2026', 'Eleven seconds', 'A file without a sender. It arrived after the pod was opened.'],
];
// The closing film. Every ending has a few letters and the film reads one of them aloud: two lines on board, one on Earth, two at the end.
// s: the scenes each line wants, one list per line. by: who signs it. if: k => only when it fits. {l} the first one lost, {n} how many came home, {x} whoever boarded twice, {c} who carries the camera, job names in braces are whoever had that job
export const MAKER = 'jensbaba';
export const LETTERS = {
  rescue: [
    { by: 'mateo', s: ['away', 'aboard facing', 'sea seawide', 'door', 'photo'], t: ['Dad. We all made it out.', '{case} counted us three times and still did not believe it.', 'I had forgotten that the sea makes a sound.', 'I still have my key. I knocked anyway.', 'There it is. Just like I promised you.'] },
    { by: 'mateo', s: ['aboard', 'earth', 'sea', 'door', 'photo'], t: ['Five seats. Five people.', 'We went to sleep behind Jupiter. We woke up next to Earth.', '{speed} kissed the raft. {kreek} says it was the salt in their eyes.', 'You left the light on. Fifteen years.', 'You would like them, Dad. All four.'] },
    { by: 'case', s: ['aboard farewell', 'facing earth', 'control sea', 'door', 'photo'], t: ['Commander\'s log. Five aboard.', 'We slept for fifteen years. It is November 2026.', 'They asked me what went wrong up there. I said the food.', 'I drove Mateo home myself.', 'All of us fit in one picture.'] },
  ],
  oalgo: [
    { by: 'case', s: ['away farewell', 'wave window', 'roof', 'door', 'photo'], t: ['Mr. Algo. Your son held the door.', 'It only works from the outside. He knew that before we did.', 'There is a cardboard helmet on your roof. I did not ask.', 'I am fifteen years late. I practised this sentence anyway.', 'He wanted you to have this.'] },
    { by: 'case', s: ['away farewell', 'wave', 'candles portrait', 'door', 'photo'], t: ['Mateo said go. So we went.', 'I looked back once. He was waving.', 'You have lit one every year since 2011. We slept through all of them.', 'I did not know what to do with my hands at your door.', 'This is how he looked at us.'] },
  ],
  partial: [
    { by: 'mateo', if: k => k.home('mateo'), s: ['window body photofloat', 'seats lastlight', 'seawide sea', 'door', 'photo'], t: ['Dad. Not all of us came back.', '{l} trained next to me for a year. I still save the seat.', 'The sea was so quiet. They told me it was 2026.', 'You did not ask me anything. Thank you.', 'We were five. Look.'] },
    { by: 'mateo', if: k => k.home('mateo'), s: ['window body', 'aboard facing drift', 'candles portrait', 'door', 'photo'], t: ['We heard {l} on the radio for a long time.', 'Then we heard ourselves.', 'They read the names out loud. It does not take long.', 'I came home, Dad. I am not sure I am back.', 'This was the good day.'] },
    { if: k => !k.home('mateo') && k.n > 1, s: ['aboard facing', 'seats', 'control', 'door', 'photo'], t: ['We left with five. {n} of us are here.', 'Nobody sits in the empty seats.', 'They had our names on a wall. Fifteen years already.', 'His father opened before I could knock.', 'This is how I want to remember it.'] },
    { if: k => !k.home('mateo') && k.n > 1, s: ['photofloat lastlight', 'window body', 'candles', 'roof drawing', 'photo'], t: ['There was no time to say it, so I am writing it down.', '{l} told us to go. {l} was not joking for once.', 'They gave us medals. I left mine on the wall.', 'I brought back what I could carry.', 'That is all of us. Before.'] },
    { if: k => k.n === 1, s: ['facing', 'seats', 'seawide sea', 'door', 'photo'], t: ['There is nobody left to check if I tell it right.', 'One seat. Four belts that never clicked.', 'I slept for fifteen years. Nobody else woke up.', 'I said all their names at the door.', 'They were here. This is the proof.'] },
  ],
  betrayal: [
    { by: 'joe', s: ['aboard', 'carrier', 'empty drawing', 'roof', 'gate'], t: ['They told me the crew was full.', 'Nobody asked why my case was warm.', 'It sleeps when I talk to it.', 'Look up tonight.', 'Now I have a crew too.'] },
    { by: 'joe', s: ['carrier', 'specimen', 'empty', 'roof', 'gate'], t: ['Science channel. One specimen. Alive.', 'It does not eat. It listens.', 'Yesterday there was one. I have stopped counting.', 'They did not follow us home. I invited them.', 'The door is open.'] },
  ],
  extra: [
    { by: 'x', s: ['doubles facing', 'left', 'sea', 'door', 'doortwice'], t: ['I am {x}. I am going home.', 'I know this name. I know how to breathe.', 'They look at me and count again.', 'I remember the door. I remember the light.', 'Something up there still says it is me. Do not let it in.'] },
    { s: ['aboard', 'doubles', 'sea', 'door', 'doortwice'], t: ['We counted six. Nobody said it out loud.', '{x} sat next to {x}.', 'On the raft only one of them was cold.', 'They both knew where the key was.', 'We still do not know which one we brought home.'] },
  ],
  loss: [
    { by: 'Earth', s: ['window body photofloat', 'fall', 'control', 'candles portrait', 'empty'], t: ['Odyssey 9, this is Earth. We lost your signal.', 'Day 3. Nobody here has gone home.', 'Day 40. They want this antenna for something else. I put my chair in front of it.', 'Day 365. I read your names out loud tonight. All five.', 'If you can hear this: the light is still on.'] },
    { by: 'Earth', s: ['photofloat lastlight', 'fall', 'control', 'roof', 'roofdawn'], t: ['The recording stops at 07:30:39.', 'We have listened to it a hundred times.', 'His father asked for a copy. We told him it was empty.', 'He is on his roof every night that it is clear.', 'He says he can still see you.'] },
  ],
};
export const ENDINGS = {
  extra: ['One too many', 'The pod came home with a copy in it.'],
  oalgo: ['O Algo', 'Mateo held the latch. {c} brought the camera home.'], rescue: ['Full rescue', 'All five came back.'], betrayal: ['Betrayal', 'One of the cases was breathing.'],
  partial: ['Partial survival', 'Some seats were empty.'], loss: ['Total loss', 'The recording ends at 07:30:39.'],
};
