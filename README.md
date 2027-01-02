# Odyssey 9: Jupiter 2011

First person horror for one to five players, in the browser on PC and phone. A fan made work of fiction. The people named in it did not take part.

## Run
No build step. Serve the folder over HTTP, for example `npm start`, and open the page.

## Test
`npm test` checks that every station is reachable, that all five roles can be finished by hand, plays complete missions with bots, and checks that nobody says or knows something impossible.
`node test/sim.mjs 24 1.3` plays 24 missions on hard and prints the endings.

## Layout
| File | Content |
|---|---|
| `src/story.js` | Chapters, tasks, dialogue, endings |
| `src/plan.js` | What is different about each mission: tasks, twists, events, who has which job |
| `src/world.js` | Ship, hull and moon layout, collision, line of sight, pathfinding |
| `src/sim.js` | Rules, Keys, abilities, endings. No rendering, runs on the host |
| `src/drama.js` | Crew votes, faults, sightings, copies that board, roll call |
| `src/ai.js` | Crew bots: perception, memory, trust, choices, Joe's schemes |
| `src/view.js` | Three.js scene, camera hands, photographs |
| `src/surface.js` | The moon: ground, craters, ice |
| `src/build.js`, `src/materials.js`, `src/post.js` | Rooms, painted textures, bloom and grading |
| `src/animate.js` | Walking, gestures and hands for the crew, movement for the Keys |
| `src/net.js` | Private rooms over PeerJS, host handover |
| `src/ui.js`, `src/icons.js`, `src/main.js` | Interface, icons, input and loop |
| `src/tasks.js` | The seven short tasks: canvas machines with their own hint, and the panel around them |
| `src/outro.js`, `src/sets.js` | Closing film: shots, plan per ending, and the sets built for it |
| `src/audio.js` | Synthesised sound and the two recordings in `assets/audio` |
| `assets/models` | One GLB per character. The five astronauts share a 17 bone skeleton |

## Credits
Characters and Keys are adapted from [Jupiter 2011 incident](https://sketchfab.com/3d-models/jupiter-2011-incident-1715713a6ad24dccb801740a358b6d0d) by [MostafaHeshamOfficial](https://sketchfab.com/MostafaHeshamOfficial), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: split into separate models, hidden arms and backpacks rebuilt, CaseOh recoloured, simplified, skeletons added.
The photo in Mateo's locker carries the mark of its maker, @vvs.efx.
Three.js and PeerJS are MIT licensed. B612 uses the SIL Open Font License.

## Closing film
Every mission ends with a film cut to the song (`src/outro.js`, cuts in `CUT`). Two recordings: `song-lyrics.mp3`, vocals alone until 13 s, and `song-music.mp3`. The vocals play when Mateo is not home, in every ending except Full rescue and Partial survival, when two or more are missing, when the camera stayed behind, and by chance in half of the other missions (`songFor`). The film asks for the song on every frame (`songAt` in `src/audio.js`), so a late or interrupted song joins at the right second. `SHOTS` holds every scene, `PLAN` what an ending can open with, `AFTER` the scenes that sometimes follow the song. The text is a letter: `LETTERS` in `src/story.js` has several per ending, and every line names the scenes it fits. Test mode, tab Endings, plays any ending, version, song or single scene, and has a button that randomizes everything.

## Music
`lobby.mp3` plays in the menus, `tension.mp3` during chases, gunfire, faults and the evacuation. Loop points are in `LOOPS` in `src/audio.js`; what counts as danger is `suspense` in `src/main.js`.
