// Chapters, tasks and lines. A task: id, station, who may do it, text, kind of interaction, seconds, prerequisites.
export const ROLES = ['mateo', 'case', 'joe', 'speed', 'kreek'];
export const INFO = { // ability: name, what it does, cooldown, icon
  mateo: { name: 'Mateo O. Algo', short: 'Mateo', job: 'Photographer', color: '#f2b84b', goal: 'Get the photographs home', ab: [['Flash', 'Stuns Keys, exposes copies', 5, 'flash'], ['Give camera', 'Hand it to Case', 1, 'give']] },
  case: { name: 'CaseOh', short: 'Case', job: 'Rescue', color: '#6fb7ff', goal: 'Save all five', ab: [['Winch', 'Pull a crewmate or a Key', 11, 'winch'], ['Gatling', 'Hold to fire', 0, 'gun']] },
  joe: { name: 'Joe Bartolozzi', short: 'Joe', job: 'Payload', color: '#ef6a60', goal: 'Bring a living Key home in secret', ab: [['Loop cameras', 'Blinds the cameras, 35 s', 40, 'loop'], ['Call Keys', 'Sends Keys to a room', 25, 'call'], ['Fake voice', 'Fakes a call for help', 30, 'voice'], ['Capture', 'Traps a Key in a case', 6, 'capture']] },
  speed: { name: 'IShowSpeed', short: 'Speed', job: 'Engineer', color: '#7de07a', goal: 'Escape with the clamp relay fixed', ab: [['Cameras', 'Watch the ship', 0, 'cams'], ['Seal vent', 'Closes a vent, 45 s', 9, 'vent'], ['Lock door', 'Locks a door, 20 s', 9, 'lock']] },
  kreek: { name: 'KreekCraft', short: 'Kreek', job: 'Pilot', color: '#b78cff', goal: 'Fly the crew out', ab: [['Verify call', 'Checks the last radio call', 10, 'verify'], ['Decoy', 'Throws a noise maker', 18, 'decoy']] },
};
const T = (id, st, who, text, kind = 'hold', dur = 4, after = [], x = {}) => ({ id, st, who, text, kind, dur, after, ...x });
export const PHASES = [
  { id: 'launch', date: 'March 23, 2011', title: 'Launch', sub: 'Cape Canaveral, pad 39', max: 260, spawn: 'hub', tasks: [
    T('l1', 'winch', 'case', 'Test the winch', 'timing', 6), T('l3', 'o2b', 'case', 'Check oxygen B', 'hold', 5, ['l1']),
    T('l4', 'sample', 'joe', 'Count the cases', 'hold', 6), T('l6', 'clamps', 'joe', 'Register clamp access', 'hold', 5, ['l4']),
    T('l7', 'locker', 'mateo', 'Get your camera', 'hold', 3), T('l8', 'locker', 'mateo', 'Check the knocking', 'hold', 4, ['l7'], { fx: 'locker' }), T('l10', 'cams', 'speed', 'Boot the cameras', 'seq', 7), T('l11', 'reactor', 'speed', 'Start the reactor', 'timing', 7, ['l10']), T('l13', 'radio', 'kreek', 'Tune the radio', 'tune', 6), T('l14', 'navcomp', 'kreek', 'Load the course', 'seq', 7, ['l13']),
    T('l17', 'window', 'mateo', 'Take a test photo', 'photo', 4, ['l8'], { shot: 'earth' }), T('l15', 'pilot', null, 'Meet on the bridge', 'gather', 3, ['*'], { scene: [['kreek', 'Mission Control, Odyssey 9. Five aboard.'], ['jynxzi', 'Copy. Jynxzi here. I have you until splashdown.'], ['speed', 'Engines are green.'], ['mateo', 'Something knocked in my locker.'], ['joe', 'It is the cold. Metal shrinks.'], ['case', 'We check it later. Sit down.'], ['jynxzi', 'Ten seconds.']], room: 'bridge' })] },
  { id: 'arrival', date: 'March 26, 2011', title: 'Arrival', sub: 'Jupiter orbit', max: 260, spawn: 'bridge', tasks: [
    T('a1', 'window', 'mateo', 'Photograph Jupiter', 'photo', 4, [], { shot: 'jupiter' }), T('a2', 'pilot', 'kreek', 'Fly the approach', 'tune', 7), T('a3', 'uplink', 'kreek', 'Send arrival signal', 'hold', 5, ['a2']),
    T('a4', 'coolant', 'speed', 'Vent the coolant', 'timing', 7), T('a5', 'breaker', 'speed', 'Reset the breakers', 'seq', 7, ['a4']), T('a6', 'o2a', 'case', 'Check oxygen A', 'hold', 5), T('a7', 'hubpanel', 'case', 'Heat dinner', 'timing', 6, ['a6']), T('a8', 'sample', 'joe', 'Hide the empty case', 'hold', 5, [], { secret: 1 }),
    T('a15', 'bunk', 'mateo', 'Write to your father', 'hold', 8, ['a1']), T('a16', 'relay', 'joe', 'Study the release relay', 'hold', 7, ['a8'], { secret: 1 }), T('a9', 'tripod', null, 'Meet in the hub', 'gather', 3, ['*'], { scene: [['case', 'Food. Sit.'], ['speed', 'We flew to Jupiter for noodles?'], ['mateo', 'My dad drove a bus for thirty years. I told him I would photograph this for him.'], ['kreek', 'Then get a good one.'], ['joe', 'What if something here wants to come back with us?'], ['speed', 'Why would you say that?'], ['joe', 'Forget it. Stand together, I will take the picture.']], room: 'hub', vote: 'battery' }),
    T('a10', 'tripod', 'joe', 'Photograph the other four', 'photo', 4, ['a9'], { shot: 'four' }), T('a11', 'tripod', 'mateo', 'Set the camera timer', 'hold', 3, ['a10']), T('a12', 'tripod', null, 'Stand together', 'group', 8, ['a11'], { room: 'hub', shot: 'group' })] },
  { id: 'hull', date: 'August 24, 2011', title: 'Spacewalk', sub: 'Outer hull', max: 240, spawn: 'hull', o2: 1, tasks: [
    T('h1', 'h_dish', 'kreek', 'Align the dish', 'tune', 8), T('h2', 'h_panel', 'speed', 'Reconnect solar power', 'seq', 8), T('h3', 'h_pipe', 'speed', 'Seal the coolant line', 'timing', 7, ['h2']), T('h4', 'h_crate', 'case', 'Winch in the crate', 'timing', 8),
    T('h5', 'h_edge', 'mateo', 'Photograph Europa', 'photo', 4, [], { shot: 'europa' }), T('h6', 'h_pipe', 'mateo', 'Photograph the scratches', 'photo', 4, ['h5'], { shot: 'scratches', fx: 'knock' }), T('h7', 'h_dish', 'joe', 'Listen to the signal', 'tune', 8, ['h1'], { secret: 1 }),
    T('h9', 'h_crate', 'case', 'Tie down the crate', 'hold', 7, ['h4']), T('h11', 'h_edge', 'kreek', 'Measure the signal', 'tune', 8, ['h1']), T('h8', 'h_lock', null, 'Back to the airlock', 'gather', 3, ['*'], { scene: [['kreek', 'There is a second signal under ours. It is counting.'], ['case', 'Up or down?'], ['kreek', 'Down.'], ['mateo', 'The scratches are on the outside of the hull.'], ['joe', 'Dust did that. Come inside.']], near: 5, vote: 'signal' })] },
  { id: 'europa', date: 'August 27, 2011', title: 'First contact', sub: 'Europa', max: 260, spawn: 'europa', o2: 1, tasks: [
    T('e1', 'e_drill', 'case', 'Start the drill', 'timing', 8), T('e2', 'e_beacon', 'kreek', 'Place the beacon', 'tune', 7), T('e3', 'e_scan', 'speed', 'Run the radar', 'seq', 8), T('e4', 'e_ridge', 'mateo', 'Photograph the ridge', 'photo', 4, [], { shot: 'ridge' }), T('e5', 'e_drill', 'joe', 'Collect the core', 'hold', 6, ['e1']),
    T('e13', 'e_beacon', 'mateo', 'Photograph the tracks', 'photo', 4, ['e4'], { shot: 'tracks' }),
    T('e6', 'e_gate', null, 'Walk to the shape', 'gather', 3, ['*'], { scene: [['speed', 'Radar says it goes down eleven kilometres.'], ['case', 'Nobody touch it.'], ['mateo', 'It is a keyhole.'], ['kreek', 'The counting stopped.'], ['joe', 'Take your picture, Mateo. Then give me a minute.']], near: 9 }), T('e7', 'e_gate', 'mateo', 'Photograph the lock', 'photo', 4, ['e6'], { shot: 'lock' }), T('e8', 'e_gate', 'joe', 'Touch the lock', 'hold', 5, ['e7'], { fx: 'wake' }),
    T('e9', 'e_lander', null, 'Run to the lander', 'gather', 2, ['e8'], { near: 6, vote: 'core' })] },
  { id: 'breach', date: 'August 29, 2011', title: 'The entrance', sub: 'Aboard Odyssey 9', max: 300, spawn: 'quarters', clock: [7 * 3600 + 13 * 60, 3.4], tasks: [
    T('b1', 'coolant', 'speed', 'Check the coolant', 'timing', 7), T('b2', 'cams', 'speed', 'Check the cameras', 'hold', 5, ['b1'], { opt: 1 }), T('b3', 'radio', 'kreek', 'Call Mission Control', 'tune', 7), T('b4', 'uplink', 'kreek', 'Repair the uplink', 'seq', 8, ['b3'], { opt: 1 }), T('b5', 'medcab', 'case', 'Get medical supplies', 'hold', 5), T('b6', 'gun', 'case', 'Take the gun', 'hold', 4, [], { from: 165, fx: 'gun' }),
    T('b7', 'locker', 'mateo', 'Pack the photographs', 'hold', 4), T('b8', 'tripod', 'mateo', 'Collect the film', 'hold', 4, ['b7']), T('b9', 'ventctl', 'joe', 'Let the Keys in', 'hold', 6, [], { secret: 1, fx: 'entrance' }), T('b10', 'sample', 'joe', 'Take a case', 'hold', 4, ['b9'], { secret: 1, fx: 'case', opt: 1 })] },
  { id: 'tape', date: 'August 29, 2011', title: 'Recording', sub: '07:30:00', max: 39, clock: [7 * 3600 + 30 * 60, 1], tasks: [] },
  { id: 'evac', date: 'August 29, 2011', title: 'Evacuation', sub: 'Six minutes', max: 360, clock: [7 * 3600 + 30 * 60 + 39, 1], tasks: [
    T('x1', 'fuel', null, 'Fuel the craft', 'timing', 20, [], { best: 'speed' }), T('x2', 'navcomp', null, 'Send the course', 'seq', 20, [], { best: 'kreek' }), T('x3', 'clamps', null, 'Unlock the clamps', 'hold', 14, [], { best: 'joe' }), T('x4', 'relay', null, 'Fix the clamp relay', 'seq', 20, ['x1'], { best: 'speed', opt: 1 }),
    T('x5', 'o2a', null, 'Carry oxygen A to the bay', 'carry', 3, [], { opt: 1, item: 'o2a' }), T('x6', 'o2b', null, 'Carry oxygen B to the bay', 'carry', 3, [], { opt: 1, item: 'o2b', best: 'case' }), T('x7', 'launch', null, 'Launch', 'launch', 5, ['x1', 'x2', 'x3'], { best: 'kreek' })] },
];
export const LINES = {
  start: { mateo: ['Camera first.', 'I promised my dad a photo.'], case: ['Five go up, five come back.', 'Checking the winch again.'], joe: ['I have my own list.', 'I will be in Cargo.'], speed: ['Two minutes. I have the engines.', 'Who touched my screens?'], kreek: ['Mission Control, radio check.', 'Course is in.'] },
  sight: { mateo: ['Key! Right here!', 'That is not one of us.'], case: ['Key! Get behind me!', 'Contact!'], joe: ['There. By the wall.', 'I see it. Stay back.'], speed: ['It is looking at me!', 'Key! Key!'], kreek: ['Key at my position.', 'One in here with me.'] },
  flee: { mateo: ['Running!'], case: ['Falling back!'], joe: ['I am leaving.'], speed: ['Nope!'], kreek: ['Moving!'] },
  help: { mateo: ['It has me!'], case: ['It is on me!'], joe: ['Get it off!'], speed: ['Help! HELP!'], kreek: ['Mayday!'] },
  down: { mateo: ['I am down.'], case: ['I am down. Keep going.'], joe: ['I need help.'], speed: ['I cannot get up!'], kreek: ['Suit breach. I am down.'] },
  coming: { mateo: ['Coming.'], case: ['I got you.', 'Hold on.'], joe: ['On my way.'], speed: ['Coming! Stay there!'], kreek: ['Copy. Moving to you.'] },
  sus: { mateo: ['Joe, what were you doing there?'], case: ['Joe. Hands where I can see them.'], joe: ['You are wrong.'], speed: ['Joe was at that vent. I saw it.'], kreek: ['Joe, that is not what the log says.'] },
  mimic: { mateo: ['That is not them!'], case: ['It is a copy!'], joe: ['It has a face now.'], speed: ['There are two of them!'], kreek: ['Fake. Shoot it.'] },
  board: { mateo: ['I am at the craft.'], case: ['In the bay. Who is missing?'], joe: ['Aboard. Let us go.'], speed: ['I am in! Where are you?'], kreek: ['In the pilot seat.'] },
  stay: { mateo: ['Go. I have the lever.'], case: ['I will hold it. Go.'], joe: ['Go.'], speed: ['I got the lever. Go!'], kreek: ['I am staying on the lever.'] },
  ok: { mateo: ['Done.'], case: ['Done.'], joe: ['Finished.'], speed: ['Fixed.'], kreek: ['Complete.'] },
  noise: { mateo: ['Did you hear that?'], case: ['Quiet.'], joe: ['It is the pipes.'], speed: ['What was that?'], kreek: ['Nothing on sensors.'] },
  copy: { live: ['I am fine. Which way?', 'Wait for me.', 'Is there a seat for me?', 'I am right behind you.', 'Do not count again.'], dead: ['I am still out here.', 'I got up. I am fine.', 'Keep the door open.', 'It does not hurt anymore.'] },
  fake: { mateo: ['I am hurt. Come to {r}!'], case: ['Need hands in {r}!'], joe: ['I am stuck in {r}.'], speed: ['Come to {r}! Quick!'], kreek: ['Everyone to {r}.'] },
};
export const TAPE = [[1, 'mateo', 'Is it recording?'], [5, 'speed', 'The lights are out.'], [9, 'kreek', 'Mayday. They are inside the ship.'], [14, 'case', 'Mateo, get behind me.'], [19, 'mateo', 'They are keys.'], [24, 'joe', 'I let them in.'], [28, 'speed', 'What did you do?'], [33, 'mateo', 'Dad, I got your picture.'], [37, 'case', 'Run!']];
// Three decisions in the quiet chapters. The bill comes later. lean: how likely a bot is to choose the first option
export const VOTES = {
  battery: { q: 'One spare GUBBY battery. Where does it go?', o: [['light', 'Lights', 'The ship stays lit in the evacuation'], ['revive', 'Medbay', 'Heal twice as fast. The wounded hold on longer']], lean: { mateo: .6, case: .15, joe: .4, speed: .85, kreek: .55 } },
  signal: { q: 'Something is counting down. Do we answer?', o: [['radio', 'Answer', 'Earth gets our course early. More Keys come'], ['voice', 'Stay silent', 'Fewer Keys. We send the course ourselves']], lean: { mateo: .5, case: .2, joe: 1, speed: .25, kreek: .7 } },
  core: { q: 'The ice core is humming. Take it?', o: [['capture', 'Take it', 'It hums near Keys and copies. They find us sooner'], ['exit', 'Leave it', 'They need longer to find us']], lean: { mateo: .55, case: .35, joe: 1, speed: .3, kreek: .6 } },
};
export const FAULTS = {
  arrival: { id: 'fault', st: 'breaker', text: 'Reset the breakers', call: 'Power is out', kind: 'seq', dur: 6, dark: .75, fail: { text: 'The spare battery burned out', pick: ['battery', -1] } },
  hull: { id: 'fault', st: 'h_dish', text: 'Cut the dish off', call: 'The dish is sending by itself', kind: 'timing', dur: 6, fail: { text: 'It got an answer from us', pick: ['signal', 0] } },
};
export const ECHO = ['Open the door for me.', 'Come to Cargo. Alone.', 'Why did you stop walking?', 'Are the others asleep?'];
// Old recordings. Two are hidden in every mission; the last one arrives after somebody makes it home
export const FILES = [
  ['1965', 'Fragment', 'A man is running. He says they are chasing him. He never says who.'],
  ['December 16, 1977', 'Cordelia', 'A solo flight crashes on a moon of Uranus. Something knocks on the hull. Then it chants. The pilot is listed as Kreek.'],
  ['April 23, 1978', 'GUBBY battery', 'First flight with a GUBBY battery. The parachute fails and the cabin burns. The pilot is listed as Kreek.'],
  ['October 3, 1980', 'Rings', 'A damaged ship tries to swing home around Saturn and hits the rings. Same name on the list. Same voice.'],
  ['1981', 'Ceres', 'Control asks a ship to identify itself. The answer is a chant.'],
  ['School photo', 'Cardboard helmet', 'Mateo wears a cardboard helmet to school. The others laugh. His father helps him build a rocket.'],
  ['Drawing', 'Full crew', 'Four boys draw a spaceship. Joe asks to come. They tell him the crew is full. He keeps the drawing.'],
  ['November 29, 2010', 'Selection', 'Jynxzi gives up his seat. Case asks him to be our voice on Earth.'],
  ['March 23, 2011', 'Locker', 'Six minutes after launch, Joe reads power in the locker. Mateo says it is calibration gear. Nobody opens it.'],
  ['August 27, 2011', 'Science channel', 'Something repeats one name all night. Joe saves the recording and tells nobody. He thinks they chose him.'],
  ['September 9, 2011', 'Eleven days', 'The signal of the escape craft stops. The families hear that the crew is in hospital.'],
  ['2018', 'KREEK-1', 'A solo pilot named Kreek samples the clouds of Jupiter. His navigation keeps telling him to turn.'],
  ['2026', 'Eleven seconds', 'A calm voice that sounds like Case says: I am still out here. Behind it, the alarm of the escape bay. That alarm ended for Case when the craft left.'],
];
// The closing film
export const MAKER = 'jensbaba';
export const PLATES = [['cordelia', 'December 16, 1977', 'Something chants outside the wreck'], ['battery', 'April 23, 1978', 'First flight on a GUBBY battery'], ['crew', 'Before the launch', 'They told Joe the crew was full'], ['locker', 'March 23, 2011', 'Nobody opened the locker'], ['chosen', 'August 27, 2011', 'It repeated one name all night'], ['twins', 'August 29, 2011', 'There are two of them'], ['eleven', 'Eleven seconds', 'I am still out here']];
export const CREDITS = [['A game by', MAKER], ['Mateo O. Algo', 'Photographer'], ['CaseOh', 'Rescue'], ['Joe Bartolozzi', 'Payload'], ['IShowSpeed', 'Engineer'], ['KreekCraft', 'Pilot'], ['Voice on Earth', 'Jynxzi'], ['Song', 'The Jupiter 2011 Incident Soundtrack'], ['Characters', 'MostafaHeshamOfficial, CC BY 4.0'], ['Story', 'After the Jupiter 2011 meme'], ['', 'Fan made fiction']];
export const ENDINGS = {
  extra: ['One too many', 'The craft came home with a copy in it.'],
  oalgo: ['O Algo', 'Mateo held the lever. Case brought the camera home.'], rescue: ['Full rescue', 'All five came back.'], betrayal: ['Betrayal', 'One of the cases was breathing.'],
  partial: ['Partial survival', 'Some seats were empty.'], loss: ['Total loss', 'Last contact 07:36:39.'],
};
