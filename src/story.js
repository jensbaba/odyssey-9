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
    case: [[['winch', 'Test the winch', 'timing', 5]], [['o2b', 'Pressurise oxygen B', 'pump', 5]], [['crates', 'Count the crates', 'sort', 5, { say: 'One more than on the list.' }]], [['clamps', 'Test the pod clamps', 'steady', 5, { say: 'Both pods respond. Good.' }]], [['table', 'Pick up the loose box', 'hold', 2, { take: 1 }], ['crates', 'Strap it down in Cargo', 'hold', 3, { drop: 1 }]], [['medcab', 'Check the medical kit', 'sort', 4], ['bed', 'Strap down the stretcher', 'steady', 4]]],
    joe: [[['sample', 'Count the specimen cases', 'sort', 5]], [['clamps', 'Get clamp access', 'seq', 5]], [['navcomp', 'Open the science channel', 'tune', 5]], [['hubpanel', 'Read the power log', 'hold', 4, { say: 'Who has something plugged in back there?' }]], [['holo', 'Load the survey of Callisto', 'wires', 5]], [['medcab', 'Take the sample labels', 'hold', 2, { take: 1 }], ['sample', 'Label the cases', 'sort', 4, { drop: 1 }]]],
    mateo: [[['locker', 'Get your camera', 'hold', 2], ['window', 'Take a test photo', 'photo', 3, { shot: 'earth' }]], [['locker', 'Unpack the calibration gear', 'wires', 5]], [['bunk', 'Hang up the drawing from home', 'hold', 3, { say: 'My dad kept it. I was six.' }]], [['table', 'Photograph somebody at work', 'photo', 3, { shot: 'crew' }]], [['tripod', 'Level the tripod', 'steady', 4]], [['locker', 'Find the knocking', 'hold', 3, { hunt: 1, fx: 'locker' }]]],
    speed: [[['cams', 'Boot the cameras', 'seq', 5]], [['reactor', 'Start the reactor', 'timing', 6]], [['breaker', 'Wire the spare breaker', 'wires', 5]], [['tanks', 'Bleed the lines', 'pump', 5]], [['relay', 'Test the release relay', 'steady', 5, { say: 'Relay sticks a bit. It\'ll do. Probably. It\'ll do.' }]], [['coolant', 'Find the leak', 'hold', 3, { hunt: 1 }], ['coolant', 'Close the leak', 'timing', 4]]],
    kreek: [[['radio', 'Tune the radio', 'tune', 5]], [['navcomp', 'Load the course', 'seq', 6]], [['pilot', 'Trim the controls', 'steady', 5]], [['uplink', 'Link up with Houston', 'wires', 5]], [['holo', 'Check the route', 'sort', 5, { say: 'Seventy two hours to Jupiter. I checked it three times.' }]], [['bunk', 'Get the flight manual', 'hold', 2, { take: 1 }], ['pilot', 'Put it by your seat', 'hold', 2, { drop: 1 }]]],
  },
  arrival: {
    case: [[['o2a', 'Pressurise oxygen A', 'pump', 5]], [['hubpanel', 'Heat dinner', 'timing', 5]], [['crates', 'Get the good food', 'hold', 2, { take: 1 }], ['table', 'Set the table', 'sort', 4, { drop: 1 }]], [['lever', 'Oil the manual latch', 'steady', 5, { say: 'This latch only works from outside the pod. Keep that in mind.' }]], [['bed', 'Medical check', 'hold', 4]], [['stow', 'Clear out the pod', 'hold', 4]]],
    joe: [[['sample', 'Hide the empty case', 'hold', 4, { secret: 1 }]], [['relay', 'Study the release relay', 'hold', 5, { secret: 1 }]], [['navcomp', 'Scan for life under the ice', 'tune', 6]], [['holo', 'Map the surface of Callisto', 'wires', 5]], [['uplink', 'Send the cover story', 'seq', 5, { say: 'Cover story is out. We\'re a survey.' }]], [['airlock', 'Learn the hatch code', 'seq', 5, { secret: 1 }]]],
    mateo: [[['window', 'Photograph Jupiter for your father', 'photo', 3, { shot: 'jupiter', say: 'There it is, Dad. Look at that light.' }]], [['bunk', 'Write to your father', 'hold', 5]], [['hubpanel', 'Photograph the crew', 'photo', 3, { shot: 'crew' }]], [['locker', 'Change the film', 'steady', 4]], [['reactor', 'Photograph the reactor', 'photo', 3, { shot: 'reactor' }]]],
    speed: [[['coolant', 'Vent the coolant', 'timing', 5]], [['breaker', 'Reset the breakers', 'seq', 5]], [['fuel', 'Check what the burn cost us', 'pump', 5, { say: 'Okay, so the engine did something and it wasn\'t me.' }]], [['cams', 'Clean up the camera feed', 'tune', 5]], [['crates', 'Get a spare battery', 'hold', 2, { take: 1 }], ['reactor', 'Install the battery', 'wires', 5, { drop: 1, say: 'GUBBY. Who\'s GUBBY? Whatever, it fits.' }]]],
    kreek: [[['pilot', 'Fly the approach', 'steady', 6]], [['radio', 'Tell Houston we made it', 'tune', 5]], [['uplink', 'Point the uplink home', 'wires', 5]], [['navcomp', 'Hold the orbit', 'timing', 5]], [['holo', 'Name the moons', 'sort', 4, { say: 'Io, Europa, Ganymede, Callisto.' }]]],
  },
  hull: {
    case: [[['h_crate', 'Winch in the crate', 'timing', 6], ['h_crate', 'Tie it down', 'hold', 4]], [['h_hatch', 'Check the outer hatch', 'steady', 5, { say: 'Handprint in the frost here. Bigger than mine.' }]], [['h_vent', 'Clear the vent cover', 'pump', 5]], [['h_lock', 'Get a repair plate', 'hold', 2, { take: 1 }], ['h_pipe', 'Bolt the plate on', 'timing', 5, { drop: 1 }]]],
    joe: [[['h_dish', 'Listen to the ice', 'tune', 6]], [['h_mast', 'Read the probe over Europa', 'wires', 5, { say: 'I\'m getting separate shapes. Hm. They all turn together.' }]], [['h_hatch', 'Measure the outer hatch', 'hold', 5, { secret: 1 }]], [['h_edge', 'Collect dust', 'pump', 4]]],
    mateo: [[['h_edge', 'Photograph Europa', 'photo', 3, { shot: 'europa' }]], [['h_pipe', 'Photograph the scratches', 'photo', 3, { shot: 'scratches', fx: 'knock' }]], [['h_mast', 'Photograph somebody outside', 'photo', 3, { shot: 'crew' }]], [['h_vent', 'Find what is tapping', 'hold', 3, { hunt: 1, fx: 'knock', say: 'It stops whenever I stop.' }]], [['h_dish', 'Photograph the dish', 'photo', 3, { shot: 'dish' }]]],
    speed: [[['h_panel', 'Reconnect solar power', 'wires', 6]], [['h_pipe', 'Seal the coolant line', 'timing', 5]], [['h_mast', 'Restart the mast', 'seq', 5]], [['h_vent', 'Open the heat vent', 'pump', 5]], [['h_crate', 'Take a cable', 'hold', 2, { take: 1 }], ['h_panel', 'Run the cable', 'steady', 5, { drop: 1 }]]],
    kreek: [[['h_dish', 'Align the dish', 'steady', 6]], [['h_edge', 'Track Europa', 'tune', 5, { say: 'Movement under the ice on Europa. Logged.' }]], [['h_mast', 'Fix the antenna', 'wires', 5]], [['h_panel', 'Read the star tracker', 'sort', 4]]],
  },
  watch: {
    case: [[['airlock', 'Check the hatch', 'steady', 4, { say: 'Hatch is shut. Checked it twice.' }]], [['medcab', 'Sort the medicine', 'sort', 4]], [['stow', 'Check the pods', 'hold', 4]], [['gun', 'Lock up the Gatling', 'seq', 5]], [['crates', 'Move the last food', 'hold', 2, { take: 1 }], ['hubpanel', 'Fill the galley', 'hold', 3, { drop: 1 }]]],
    joe: [[['navcomp', 'Listen to the ice', 'tune', 6]], [['holo', 'Read the probe over Europa', 'wires', 5, { say: 'I\'m getting separate shapes. Hm. They all turn together.' }]], [['airlock', 'Practise the hatch code', 'seq', 4, { secret: 1 }]], [['sample', 'Count the cases again', 'sort', 4]]],
    mateo: [[['window', 'Photograph Jupiter at night', 'photo', 3, { shot: 'jupiter' }]], [['bunk', 'Photograph whoever is awake', 'photo', 3, { shot: 'crew' }]], [['table', 'Find the humming', 'hold', 3, { hunt: 1, say: 'It was in here a second ago, I swear.' }]], [['locker', 'Look at the school photo', 'hold', 4, { say: 'I wore that helmet to school for a week.' }]], [['reactor', 'Photograph the reactor', 'photo', 3, { shot: 'reactor' }]]],
    speed: [[['cams', 'Watch the night cameras', 'steady', 6, { say: 'Camera six just moved. Who\'s moving camera six?' }]], [['breaker', 'Find the dead breaker', 'wires', 5]], [['coolant', 'Find the dripping', 'hold', 3, { hunt: 1 }]], [['tanks', 'Bleed the lines', 'pump', 5]]],
    kreek: [[['radio', 'Log the movement under the ice', 'tune', 6, { say: 'That\'s not drift. It\'s swimming.' }]], [['pilot', 'Correct the orbit', 'steady', 5]], [['uplink', 'Send the log to Houston', 'seq', 5]], [['holo', 'Plot the shapes', 'sort', 4]]],
  },
  callisto: {
    case: [[['e_drill', 'Start the drill', 'timing', 6]], [['e_flag', 'Set up the safety line', 'steady', 5]], [['e_lander', 'Unload the medical box', 'hold', 2, { take: 1 }], ['e_beacon', 'Leave it at the beacon', 'hold', 2, { drop: 1 }]], [['e_crater', 'Check the edge of the crater', 'hold', 4, { say: 'Walls are smooth all the way down. I don\'t like that.' }]]],
    joe: [[['e_drill', 'Collect the core', 'pump', 5]], [['e_vent', 'Measure the vent', 'tune', 5, { say: 'The air goes in, and then it comes back out.' }]], [['e_wreck', 'Copy the numbers off the wreck', 'sort', 5, { secret: 1 }]], [['e_scan', 'Match the signal', 'wires', 5]]],
    mateo: [[['e_ridge', 'Photograph the ridge', 'photo', 3, { shot: 'ridge' }]], [['e_wreck', 'Photograph the old capsule', 'photo', 3, { shot: 'wreck', say: 'It says NKSA on the side. Who\'s NKSA?' }]], [['e_vent', 'Photograph the vent', 'photo', 3, { shot: 'vent' }]], [['e_beacon', 'Photograph the tracks', 'photo', 3, { shot: 'tracks' }]], [['e_flag', 'Photograph the crew on the ice', 'photo', 3, { shot: 'crew' }]]],
    speed: [[['e_scan', 'Run the radar', 'seq', 6]], [['e_crater', 'Plant a sensor', 'pump', 4]], [['e_lander', 'Keep the engine warm', 'timing', 5]], [['e_drill', 'Free the drill', 'steady', 5, { say: 'Something was holding on to the drill. I felt it pull.' }]]],
    kreek: [[['e_beacon', 'Place the beacon', 'tune', 6]], [['e_wreck', 'Read the flight plate', 'wires', 5, { say: 'Flight plate says the pilot is Kreek. Same spelling.' }]], [['e_lander', 'Plot the way back', 'sort', 4]], [['e_ridge', 'Measure the ridge', 'steady', 5]]],
  },
  breach: {
    case: [[['medcab', 'Get medical supplies', 'hold', 3]], [['clamps', 'Arm the pod', 'seq', 5]], [['o2b', 'Top up oxygen B', 'pump', 5]], [['hubpanel', 'Wake everyone up', 'hold', 3, { say: 'Morning. Everybody up. Answer me, please.' }]], [['stow', 'Load the first aid', 'sort', 4]]],
    joe: [[['bed', 'Act normal', 'hold', 4]], [['cams', 'Look who is awake', 'steady', 4]], [['holo', 'Plot where they will come from', 'wires', 5, { secret: 1 }]]],
    mateo: [[['locker', 'Pack the photographs', 'hold', 3]], [['tripod', 'Collect the film', 'steady', 4]], [['cams', 'Photograph the screen', 'photo', 3, { shot: 'screen' }]], [['bunk', 'Take down the drawing', 'hold', 3]], [['bed', 'Photograph the crew once more', 'photo', 3, { shot: 'crew' }]]],
    speed: [[['coolant', 'Check the coolant', 'timing', 5]], [['cams', 'Find out what crossed camera four', 'steady', 5, { say: 'Uh, guys? That wasn\'t one of us.' }]], [['breaker', 'Find the short circuit', 'wires', 5]], [['reactor', 'Turn the reactor down', 'pump', 5]], [['fuel', 'Warm up the fuel line', 'timing', 5]]],
    kreek: [[['radio', 'Call Houston', 'tune', 6, { say: 'I can hear Houston. They can\'t hear me.' }]], [['uplink', 'Repair the uplink', 'wires', 6]], [['navcomp', 'Save the way home', 'seq', 5]], [['pilot', 'Hold the ship steady', 'steady', 5]]],
  },
};
// Evacuation: the first three always, one of the others on top in most missions
export const EVAC = {
  x1: [['fuel', 'Fuel the craft', 'timing'], ['fuel', 'Pump fuel to the craft', 'pump'], ['tanks', 'Open the reserve tank', 'steady']], x2: [['navcomp', 'Send the course', 'seq'], ['pilot', 'Send the course from the bridge', 'steady'], ['uplink', 'Send the course by uplink', 'wires']], x3: [['clamps', 'Unlock the clamps', 'hold'], ['clamps', 'Force the clamps', 'wires']],
  x8: [['reactor', 'Keep the reactor alive', 'pump', 'speed'], ['breaker', 'Power the bay doors', 'wires', 'speed'], ['coolant', 'Stop the coolant fire', 'timing', 'case'], ['radio', 'Call Earth one last time', 'tune', 'kreek'], ['airlock', 'Shut the outer hatch', 'steady', 'case']],
};

// ---- scenes, one version per mission. ['*', event] makes something happen
const LOCKER = [[['joe', 'Mateo, your locker\'s drawing power.'], ['mateo', 'Calibration gear. It can stay on.'], ['joe', 'Low reading. Fine, carry on.']], [['joe', 'I\'ve got a power draw in Mateo\'s locker.'], ['mateo', 'Yeah, that\'s the calibration kit.'], ['speed', 'Bro, we\'re going to Jupiter. Leave his locker alone.']], [['joe', 'Six minutes in and something\'s on that should be off. Mateo\'s locker.'], ['mateo', 'That\'s mine. Calibration gear.'], ['joe', 'Okay. I\'ll write that down.']]];
export const SCENES = {
  launch: [
    [['kreek', 'Houston, Odyssey 9. Five in their seats.'], ['jynxzi', 'Copy. For anyone listening, this is a satellite test.'], ['speed', 'A satellite with a kitchen.'], ['jynxzi', 'Ten seconds.'], ['*', 'liftoff']],
    [['case', 'Helmets. Belts. If you need to go, too late.'], ['kreek', 'Houston, we\'re ready up here.'], ['jynxzi', 'You\'re go. Bring me something back.'], ['*', 'liftoff']],
    [['jynxzi', 'Odyssey 9, last chance to change your mind.'], ['case', 'You had that seat, Jynxzi.'], ['jynxzi', 'And I gave it up. Three, two, one.'], ['*', 'liftoff']],
  ].flatMap(a => LOCKER.map(b => [...a, ...b])),
  arrival: [
    [['case', 'Sit down, it\'s getting cold.'], ['speed', 'Three days. Nobody gets to Jupiter in three days.'], ['kreek', 'The engine did it on its own. I only steered.'], ['mateo', 'I told my dad I\'d bring him a picture of it. I was seven.'], ['joe', 'Get closer then, all of you. I\'ll take this one.']],
    [['kreek', 'So what does everyone at home think we\'re doing?'], ['joe', 'A survey. No crew.'], ['speed', 'Wait, so I\'m not even here? Officially?'], ['case', 'You can still do the dishes.'], ['joe', 'Stand together for a second. I\'ve got the camera.']],
    [['mateo', 'He worked nights for a year to buy me a telescope.'], ['case', 'Your dad?'], ['mateo', 'We looked at Jupiter with it. It was about this small.'], ['speed', 'Man, look at it now.'], ['joe', 'Get together. I\'ll take the picture.']],
    [['speed', 'Yo, remember the rocket we drew? The four of us?'], ['kreek', 'You wanted a pool in it.'], ['joe', 'I drew one too. I was in mine.'], ['case', 'Well, you\'re in this one.'], ['joe', 'Yeah. Stand still, I\'ll do the photo.']],
  ],
  hull: [
    [['kreek', 'I have movement under the ice on Europa. A lot of it.'], ['speed', 'Like, fish?'], ['kreek', 'Unknown. They all turned at the same second.'], ['mateo', 'Something scratched the hull. On the outside.'], ['case', 'We talk about this inside.']],
    [['mateo', 'Who was knocking on the hull just now?'], ['speed', 'Not me. I was, no, not me.'], ['case', 'Everyone\'s here. I counted.'], ['joe', 'Maybe the metal\'s cooling down.'], ['kreek', 'Can we do this inside, please?']],
    [['case', 'Everyone back? I count five.'], ['kreek', 'The shapes under Europa stopped when we powered the dish.'], ['joe', 'So they noticed us.'], ['speed', 'Why do you sound happy about that?'], ['joe', 'I\'m a scientist. What do you want me to say?']],
  ],
  watch: [
    [['kreek', 'Look at this. Under the ice, on Europa.'], ['speed', 'Wait, they all turn together.'], ['case', 'How big?'], ['kreek', 'Bigger than the ship.'], ['joe', 'I\'d like to go down there.'], ['case', 'We do Callisto. Nobody goes near Europa.']],
    [['case', 'Who walked past my bunk?'], ['speed', 'I was on the cameras. All night.'], ['mateo', 'I was asleep.'], ['kreek', 'Something touched the hull at three. I logged it.'], ['joe', 'Ships creak. Go back to bed.']],
    [['mateo', 'I keep hearing a hum. It\'s never in the same place.'], ['speed', 'It\'s the pipes, man.'], ['mateo', 'It followed me down the corridor.'], ['kreek', 'Europa gets loud at the same time. I checked.'], ['case', 'Then nobody sleeps alone tonight.']],
  ],
  callisto: [
    [['speed', 'Radar\'s not finding a bottom. There\'s no bottom.'], ['case', 'Nobody touches it.'], ['mateo', 'It looks like a keyhole.'], ['kreek', 'Europa went quiet. All of it, just now.'], ['joe', 'Take your picture, Mateo. Then give me a minute.']],
    [['case', 'Who builds a door on Callisto?'], ['kreek', 'No markings. No record of it either.'], ['speed', 'Yeah, I want to go back to the ship.'], ['joe', 'One photo and one reading. Then we go.']],
    [['mateo', 'There\'s no frost around it. It\'s warm.'], ['speed', 'Case, I don\'t like this. I\'m serious, I don\'t like it.'], ['case', 'Two minutes.'], ['joe', 'I only need one.']],
  ],
};
// Small talk between two or three people who happen to stand close. Each runs once per mission at most
export const CHATS = [
  [['speed', 'Did you sleep? You look like you didn\'t sleep.'], ['kreek', 'You talked to the cameras all night.']], [['case', 'How\'s the pod?'], ['speed', 'We\'re a seat short if nobody fills the bottles.'], ['case', 'Then fill the bottles.']], [['mateo', 'Say something for the camera.'], ['speed', 'Hi Mom! Hi. Is it on?'], ['mateo', 'It only does photos.']],
  [['joe', 'Do you think they can hear us?'], ['mateo', 'Who?'], ['joe', 'Never mind.']], [['kreek', 'Left or right on that dish?'], ['speed', 'Left. No, wait.'], ['kreek', 'Speed.'], ['speed', 'I\'m thinking!']], [['case', 'Did you eat?'], ['mateo', 'Twice.'], ['case', 'Good. Dinner\'s at six.']],
  [['speed', 'Okay, if you had to leave one thing behind?'], ['case', 'You.'], ['speed', 'No, for real.'], ['case', 'For real.']], [['joe', 'You let me in, in the end.'], ['case', 'You passed the tests.'], ['joe', 'Before that you said it was full.'], ['case', 'Yeah. I did.']], [['kreek', 'The old flight files stop in 1977.'], ['joe', 'What happened in 1977?'], ['kreek', 'I don\'t know. There\'s a page missing.']],
  [['mateo', 'My dad thinks I\'m in Houston.'], ['kreek', 'So does mine.']], [['speed', 'What\'s in your locker?'], ['mateo', 'Calibration gear.'], ['speed', 'You said that last time.'], ['mateo', 'It\'s still in there.']], [['case', 'Joe. You were up late.'], ['joe', 'I had data coming in.'], ['case', 'At four?'], ['joe', 'Were you checking on me?']],
  [['kreek', 'The radio did it again.'], ['speed', 'Did what?'], ['kreek', 'Said good morning. I hadn\'t called anyone yet.']], [['mateo', 'Hold still. The light\'s good right there.'], ['case', 'I\'m carrying something.'], ['mateo', 'I know. Two seconds.']], [['joe', 'What would you ask them?'], ['speed', 'Ask who?'], ['joe', 'If something lived out here.'], ['speed', 'Nah. I\'m not talking to it.']],
  [['speed', 'I fixed that screen yesterday.'], ['case', 'And?'], ['speed', 'And now it\'s showing yesterday.']], [['case', 'If I say pod, you go to the pod.'], ['mateo', 'And you?'], ['case', 'I\'m right behind you.']], [['kreek', 'Three days to get here. Five months of circles.'], ['mateo', 'I don\'t mind the circles. Look at it.']],
  [['joe', 'I kept that drawing, you know.'], ['mateo', 'Which one?'], ['joe', 'The rocket. It doesn\'t matter.']], [['speed', 'Do you hear a beep?'], ['case', 'No.'], ['speed', 'There. No? Okay.']], [['mateo', 'How many photos do I have left?'], ['kreek', 'How would I know?'], ['mateo', 'You count everything.']],
];
// Five voices. Mateo looks at people, Case counts them, Joe dodges, Speed trips over his own words, Kreek reports. {in} becomes a place, {n} a name
export const LINES = {
  start: { mateo: ['Let me grab the camera first.', 'Somebody remind me to call my dad.', 'I packed twice and I still forgot something.', 'Does it smell like paint in here?'], case: ['Lists, please. Do your lists.', 'I\'m in Cargo if you need me.', 'Take your time. Do it right.', 'All five here? Good.'], joe: ['I\'ve got my own list, thanks.', 'I\'ll be with the cases.', 'Don\'t wait for me.', 'Is the science channel on already?'], speed: ['Who touched my screens?', 'Engines are warm. Let\'s go, let\'s go!', 'Give me two minutes. Three. Three minutes.', 'Something\'s beeping and it\'s not me. Is it me?'], kreek: ['Houston, radio check.', 'Course is in. Checking it again.', 'I\'ll be up front.', 'Everyone stay off the dish, please.'] },
  sight: { mateo: ['There\'s one {in}.', 'It\'s {in}. It looked right at me.', 'I can see its eyes {in}.', 'Don\'t come this way. One {in}.'], case: ['One {in}. Get behind me.', 'Contact {in}. Stay together.', 'One {in}. Nobody run.', 'Eyes on one, {in}.'], joe: ['There\'s one {in}. Keep your voice down.', 'It\'s {in}. I think it\'s looking for something.', 'One {in}. Don\'t move so much.'], speed: ['Okay, okay, there\'s one {in}!', 'Nope. Nope. One {in}!', 'What is, yo, it\'s {in}!', 'It\'s right there! {in}, right there!'], kreek: ['One Key {in}.', 'Contact {in}. Moving.', 'I have one {in}. Avoid it.', 'Sighting {in}, close.'] },
  flee: { mateo: ['I\'m going, I\'m going.', 'I can\'t stay here.', 'It\'s too close.'], case: ['Falling back.', 'Other way.', 'Too close. Moving.'], joe: ['I\'m leaving.', 'No. Not like this.'], speed: ['I\'m out. I\'m out!', 'Move, move, move!', 'Wrong room, wrong room!'], kreek: ['Leaving this position.', 'Changing rooms.', 'Relocating.'] },
  help: { mateo: ['It\'s got me! {in}!', 'Get it off me! I\'m {in}!', 'Somebody, please! {in}!'], case: ['It\'s on me! {in}!', 'Need a hand {in}. Now!', 'Can\'t reach the gun! {in}!'], joe: ['Get it off! I\'m {in}!', 'Why me? Get it off! {in}!'], speed: ['It got my arm! {in}!', 'Get in here! {in}! Get in here!', 'I can\'t get it, I can\'t get it off! {in}!'], kreek: ['Mayday, {in}! It has me!', 'I need somebody {in}, now!'] },
  down: { mateo: ['I can\'t feel my legs. I\'m {in}.', 'I\'m down {in}. Don\'t all come.', 'I\'m on the floor {in}.'], case: ['I\'m down {in}. Keep working.', 'It got my leg. I\'m {in}.', 'I\'m hit, {in}. Finish the job first.'], joe: ['I need help. {in}.', 'They weren\'t supposed to hurt me. I\'m {in}.', 'I\'m down {in}. Hello?'], speed: ['I can\'t get up! I\'m {in}!', 'I\'m hurt. I\'m really hurt. {in}.', 'Don\'t leave me {in}, please, don\'t.'], kreek: ['Suit breach. I\'m down {in}.', 'I\'m down {in}. Can\'t walk.', 'Man down {in}. It\'s me.'] },
  coming: { mateo: ['On my way. Keep talking to me.', 'Hold on, I\'m close.', 'Stay awake, okay? I\'m coming.'], case: ['I\'ve got you. Hold on.', 'Coming. Press on it.', 'Stay put. I\'m coming.'], joe: ['I\'m on my way.', 'Coming. Don\'t shout.'], speed: ['I\'m coming! Don\'t move!', 'I\'m running, I\'m running!', 'Hold on! Wait, which way? Got it!'], kreek: ['Copy. Moving to you.', 'I heard you. On my way.', 'Almost there.'] },
  sus: { mateo: ['{n}, what were you doing in there?', '{n}, it walked right past you.', '{n}, look at me. What\'s going on?'], case: ['{n}. Show me your hands.', '{n}, stay where I can see you.', 'They don\'t touch {n}. Anyone else notice?'], joe: ['You\'re wrong about me.', 'Ask {n} where they were.', 'Why is nobody asking {n}?'], speed: ['{n} was right next to it! Nothing happened!', 'I saw that on camera, {n}.', 'Nobody go with {n}. I\'m serious.'], kreek: ['{n}, that\'s not what the log says.', 'They go around {n}. Every time.', '{n}, you opened something. What was it?'] },
  mimic: { mateo: ['That\'s not {n}. Look at the eyes.', 'Guys, that isn\'t {n}.'], case: ['That\'s a copy of {n}.', 'Step away from {n}. That\'s not them.'], joe: ['It learned a face.', 'That one isn\'t {n}.'], speed: ['There\'s two of them! There\'s two {n}!', 'I just saw {n} somewhere else!'], kreek: ['Fake. {n} isn\'t here.', 'Negative, that\'s not {n}.'] },
  self: { mateo: ['That one isn\'t me! I\'m over here!', 'Why does it have my face?'], case: ['That\'s not me. I\'m me.', 'I\'m over here. Don\'t follow that one.'], joe: ['That isn\'t me. I swear.', 'It took my face.'], speed: ['Yo, that\'s me! That\'s not me! I\'m me!', 'Why is there another me?'], kreek: ['Negative. That one isn\'t me.', 'I\'m here. That\'s a copy.'] },
  board: { mateo: ['I\'m at the pod. Who\'s missing?', 'I saved you all a seat.'], case: ['I\'m in the bay. Count off.', 'Pod\'s open. Come on.'], joe: ['I\'m in. Can we go?', 'Aboard.'], speed: ['I\'m in! Where is everybody?', 'Door\'s open, hurry up!'], kreek: ['In my seat. Waiting on you.', 'Engine\'s warm. Ready when you are.'] },
  stay: { mateo: ['Give him the picture. I have the latch.', 'It only works from out here. Go.', 'Go on. I have it.'], case: ['I\'ve got the latch. Go.', 'Commander goes last. Go.'], joe: ['I opened it. I\'ll close it.', 'Go. I owe you that.'], speed: ['I got it. Don\'t look at me like that, go!', 'Somebody has to. Go, go!'], kreek: ['The computer flies it. I have the latch.', 'I\'m staying. The course is in.'] },
  film: { mateo: ['The film\'s still in my locker. Don\'t wait for me.', 'I left the pictures. I promised him.', 'One minute. I need that film.'] },
  ok: { mateo: ['Done.', 'That looks right.', 'Got it.'], case: ['Done.', 'Next.', 'All good here.'], joe: ['Finished.', 'That\'s done.'], speed: ['Fixed it!', 'It works. Don\'t ask me how.', 'Done, next!'], kreek: ['Complete.', 'Done. Logged.'] },
  noise: { mateo: ['Did you hear that?', 'It\'s behind the wall.', 'Did somebody say my name?'], case: ['Quiet a second.', 'Who\'s in the back?', 'That wasn\'t the engine.'], joe: ['It\'s the pipes.', 'Leave it.', 'I didn\'t hear anything.'], speed: ['What was that?', 'Tell me that was you. Was that you?', 'Nope. I heard that. Nope.'], kreek: ['Nothing on sensors. I heard it too.', 'That came from aft.', 'Everybody stop for a second.'] },
  ack: { mateo: ['Okay.', 'Right behind you.'], case: ['Copy.', 'Will do.'], joe: ['Fine.', 'If you say so.'], speed: ['Got you.', 'On it, on it.'], kreek: ['Copy that.', 'Understood.'] },
  refuse: { mateo: ['Not with you. Sorry.', 'I\'d rather not.'], case: ['No. I\'ve got people to count.', 'Not now.'], joe: ['I\'m busy.', 'No.'], speed: ['I\'m not going in there.', 'No chance, bro.'], kreek: ['Negative.', 'Can\'t. Busy.'] },
  thanks: { mateo: ['Thank you. I mean it.', 'I thought that was it.'], case: ['Thanks. Keep moving.', 'I owe you dinner.'], joe: ['You didn\'t have to do that.', 'Thanks.'], speed: ['I\'m good, I\'m good. Thank you.', 'Oh my God. Thank you, man.'], kreek: ['Back up. Thanks.', 'On my feet. Thank you.'] },
  lost: { mateo: ['{n} isn\'t moving. Guys?', 'We lost {n}.', '{n}? Please.'], case: ['{n}\'s gone. Keep moving.', 'We lost {n}. Stay together.'], joe: ['{n} wasn\'t supposed to die.', 'It\'s {n}. This isn\'t what they told me.'], speed: ['{n}\'s dead. {n}\'s actually dead.', 'I was just talking to {n}! Just now!'], kreek: ['I found {n}. No pulse.', 'Houston, we lost {n}. If you can hear this.'] },
  guard: { mateo: ['Go ahead. I\'ll watch the door.', 'I\'ll look the other way for you.'], case: ['Keep working. I\'ve got the door.', 'I\'m right here.'], joe: ['I\'ll stand here.', 'Go on. I\'m watching.'], speed: ['I got your back. Hurry though.', 'You work, I watch. Work faster.'], kreek: ['Covering you.', 'I have the door.'] },
  turned: { mateo: ['They were never talking to me.'], case: ['They lied to me. Get to the pod, all of you.'], joe: ['They weren\'t saying hello. It\'s how they hunt. Get the gun!', 'They don\'t want me either. I\'m sorry. Run!', 'I thought they picked me. Mateo, they\'re saying your name now.'], speed: ['They\'re coming for me too! We had a deal!'], kreek: ['I read it wrong. All of it.'] },
  copy: { live: ['I\'m fine. Which way?', 'Wait for me.', 'Is there a seat for me?', 'I\'m right behind you.', 'You don\'t have to count again.', 'I was here the whole time.', 'Why is everyone so quiet?', 'Where did the other one go?'], dead: ['I\'m still out here.', 'I got up. I\'m fine.', 'Keep the door open.', 'It doesn\'t hurt anymore.', 'You left without me.', 'I found another way around.'] },
  fake: { mateo: ['I\'m hurt. I\'m {in}.', 'Somebody, please! {in}!'], case: ['Need a hand {in}. Now!', 'I\'m down {in}. Hurry.'], joe: ['I need help. {in}.', 'I\'m stuck {in}.'], speed: ['I\'m {in}! Hurry!', 'I\'m hurt. I\'m really hurt. {in}.'], kreek: ['I need somebody {in}, now!', 'I\'m down {in}. Can\'t walk.'] },
};
// What goes first on the radio. 2 cuts in, 1 waits its turn, the rest is only said when it is quiet
export const URGENT = { help: 2, down: 2, stay: 2, lost: 2, mimic: 2, self: 2, turned: 2, sight: 2, sus: 1, film: 1, coming: 1, start: 1 };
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
    { by: 'joe', s: ['carrier', 'specimen', 'empty', 'roof', 'gate'], t: ['Science channel. One specimen. Alive.', 'It does not eat. I have tried everything.', 'Yesterday there was one. I have stopped counting.', 'They did not follow us home. I invited them.', 'The door is open.'] },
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
