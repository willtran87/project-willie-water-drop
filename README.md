# Willie Water Drop

An educational side-scrolling runner game built to celebrate [Drinking Water Week](https://www.awwa.org/communications-and-outreach/drinking-water-week/). Players guide Willie the Water Drop through 30 levels at 5 stops across town, dodging obstacles and answering water conservation trivia.

**Play in your browser:** [https://willtran87.github.io/project-willie-water-drop/](https://willtran87.github.io/project-willie-water-drop/)

Originally created for the City of Bloomington, MN as a Water Week engagement tool.

![Willie Water Drop title screen, with Willie running along a park path past a bandshell and the Bloomington water tower](docs/screenshots/title.png)

| Town Map | Stop Map | Runner Gameplay |
| :---: | :---: | :---: |
| ![Painted map of Bloomington on a wooden table, with a water main winding through five districts, with a stop in each](docs/screenshots/levels.png) | ![Painted map of Current Affairs, the third stop, with the water main crossing a creek between six level stops and Willie standing on the third](docs/screenshots/day-map.png) | ![Willie Water Drop gameplay at Drip Training, with Willie jumping over a fire hydrant](docs/screenshots/gameplay.png) |
| *5 themed stops along one water main* | *30 levels with progressive mechanics* | *Dodge hydrants and water meters to hit the score target* |

## Tech Stack

- **Game Engine:** [Phaser 3](https://phaser.io/) (WebGL/Canvas rendering, Arcade physics)
- **UI Shell:** React 19 + React Router 7
- **Styling:** Tailwind CSS 4
- **Build:** Vite 6
- **Language:** TypeScript

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build & Test

```bash
npm run build
npm run preview
npm test
```

### Deployment

Every pull request is tested and built by [GitHub Actions](.github/workflows/ci.yml). Each push to `main` that passes is published to the live site through the `gh-pages` branch, so don't edit that branch by hand.

## Project Structure

```
src/
  art/                     # Every sprite is drawn by code when the game loads
    shapes.ts              # Geometry: circles, polygons, curves and how they combine
    raster.ts              # Smooth-edged painting, lighting and colour ramps
    watercolour.ts         # The marks that paint leaves on paper
    toon.ts                # Gloves, boots, bendy limbs and eyes for the cartoon characters
    palette.ts             # The muted inks each stop's landscape is printed in
    noise.ts               # Seeded randomness
    willie.ts              # Willie's poses and run cycle
    states.ts              # Willie as a block of ice and as a cloud of steam
    vehicles.ts            # Jet truck, vans, pickup and snowplow, each with a face and a bounce
    obstacles.ts           # Hydrants, water meters and a root ball: cross, startled, laughing, smug and sulking. A traffic cone
    taps.ts                # A leaky tap, and one that has been shut off
    alphabet.ts            # The game's own letters, for the font and for the road signs
    signs.ts               # Boards beside the road
    scenery.ts             # Trees, clouds, water towers, street furniture
    landmarks.ts           # Each stop's landmark, street lamps and headlights
    places.ts              # Which trees, buildings and hills each stop has
    sun.ts                 # Faces and moods of the sun, the moon and the water towers
    critters.ts            # Birds, ducks, a goose, a periscope, flowers, fireflies and puffs of dust
    maps.ts                # The map of the town, one of each stop, and the way through them
    backdrop.ts            # Sky, hills, town, river, road, ground, puddles and rain for each stop
    underground.ts         # The soil and the water main under the path, for upright phones
    weather.ts             # How each kind of weather changes the light
    boss.ts                # The moods that every boss has, his face, and the arrow at whatever needs doing
    drippy.ts              # Drippy the leaky faucet, his moods, and everything that comes out of him
    murk.ts                # The Murk, his waves, and the machine that clears him up
    al.ts                  # Al G. Bloom, his pond, and leaves in the wind and in the bag
    flusher.ts             # The Phantom Flusher, dyed water, and heaps of meters
    greasy.ts              # Big Greasy, lumps, wipes, and the jet of water
    film.ts                # What only the films need: the main from the inside, valves, a tap and the other drops
    jet.ts                 # The water out of an open hydrant, in the films and after a stop
    sprites.ts             # List of sprites by name
    sheet.ts               # Draws one sprite, with all its frames, as plain pixels
    canvas.ts              # Turns sprites into images for Phaser and React
    studio.ts              # Shares the drawing between background threads, most urgent first
    worker.ts              # What each of those threads runs
  audio/                   # Every sound is made by code too, with Web Audio
    songs.ts               # The menu theme and a song for each stop and each boss
    notation.ts            # How songs are written down, bar by bar
    instruments.ts         # Trumpet, clarinet, trombone, piano, banjo, drums, birds...
    effects.ts             # Jumps, splashes, fanfares, buttons and water
    music.ts               # Plays the songs, and builds them up during a level
    mixer.ts               # Loudness, echo and the underwater muffle
  opening/                 # The film that opens the game, and everything it shares with the ending
    script.ts              # When everything happens, and the captions
    shots.ts               # The shots, from first to last, and every sprite they need
    set.ts                 # The town, the map, the main, the storm and those who play in them
    reel.ts                # What makes a film: its shots, cast, music and sounds
    film.ts                # All of the opening in one download
    stage.ts               # The camera, light, splashes, and sprites kept ready for it
    score.ts               # The music, written down like the songs
    sounds.ts              # Drips, slamming valves, thunder, the truck...
    orchestra.ts           # Plays both in step with a film
    projector.ts           # Shows a film as sharply as the device can manage
  ending/                  # The film for those who have cleared every level
    script.ts, shots.ts, score.ts, sounds.ts, film.ts # The same parts as the opening has
  game/
    textures.ts            # Registers a level's sprites and animations with Phaser
    layout.ts              # Picture size and shape, and sharper drawing on high-resolution screens
    config.ts              # Phaser game configuration
    events.ts              # React <-> Phaser event bridge
    timing.ts              # Refresh-rate independent movement
    SteadyGame.ts          # Slows everything down together on a device that can't keep up
    scenes/
      PreloadScene.ts      # Sprite drawing
      PlayScene.ts         # Main gameplay loop
    objects/
      Player.ts            # Willie / Jet-Willie sprite and physics
      Obstacle.ts          # Pooled obstacle sprites
      ObstacleSpawner.ts   # Spawn timing and placement logic
      RoadSigns.ts         # A rhyme beside the road, one sign at a time
      RunawayDuck.ts       # The rubber duck hidden in every level with a target
      BossFight.ts         # What all bosses have in common, from coming up through the path to being fixed
      Drippy.ts, Murk.ts, AlGBloom.ts, PhantomFlusher.ts, BigGreasy.ts # The three rounds of each boss
      bosses.ts            # Which of them is which
      DuckParade.ts        # The ones already caught, following Willie around
      LeakyTap.ts          # A tap that drips in time with the music
  components/
    game/
      PhaserGame.tsx       # Phaser lifecycle wrapper
      LevelIntro.tsx       # Title card while a level loads, with Willie running along the filling pipe
      HudOverlay.tsx       # Score meter, gauge, pause button and hints
      PauseMenu.tsx        # Keep running, start over, leave, sound and music
      ResumeCountdown.tsx  # 3-2-1 after a pause
      GameOverOverlay.tsx  # Death screen
      TriviaModal.tsx      # Trivia question UI
      LevelClearedOverlay.tsx # Win screen and next level, with a celebration for a whole stop
    ui/
      Logo.tsx             # The name of the game
      Water.tsx            # Water that rises and drains between screens
      Sign.tsx             # Paper card for menus, questions and results, often with a character on top
      Showing.tsx          # Plays a film, with its captions, its music and a way out
      Film.tsx             # Grain of old film over every screen, and the paper the menus are painted on
      Gauge.tsx            # Pipe that fills with water, with a valve at each checkpoint
      HydrantSpray.tsx     # Water arching over Willie after a stop, and at the end of the trip
      MapSheet.tsx         # A map on the table, with the water main and Willie running along it
      LevelStop.tsx        # One level's valve on the stop's water main
      icons.tsx            # Button icons
      SettingButton.tsx    # Turns sound or music on and off
      HoldButton.tsx       # Has to be held down, for what can't be undone
      StopTiles.tsx        # The five stops as small squares of sky
      BackLink.tsx         # The way back up, from a level's map to the town to the title screen
      Sprite.tsx           # Generated sprite as an image
      Portrait.tsx         # A character's picture for the cast
      Scene.tsx            # A stop's landscape for the menus in any weather, still or moving
      Poke.tsx             # What the characters on the title screen do when they are poked
      whenDrawn.ts         # Waits until the screen's pictures are complete
  pages/
    Guard.tsx              # Asks whether to play the opening or skip it, every time the game is loaded
    OpeningPage.tsx        # The opening, with that question
    FinalePage.tsx         # The ending, once every level has been cleared
    TitlePage.tsx          # Title screen, main menu and settings
    LevelSelectPage.tsx    # Map of the town, and one for each stop
    FactsPage.tsx          # Every water fact the player has found, on slips of paper taped to the table
    CastPage.tsx           # Everybody there is to meet, with what they have to do with water and a picture or a silhouette
    GamePage.tsx           # Game + HUD + modals
    lazyGame.ts            # Fetches the game and its engine after the menus
    EndingPage.tsx         # What the player's trip came to, with the ducks they caught
    NotFoundPage.tsx       # Unknown addresses and level numbers
  data/
    days.ts                # Name, story and tips for each stop
    levels.ts              # 30 level configurations
    bosses.ts              # What the bosses are called, what to do about them, and how they are afterwards
    trivia.ts              # Three trivia questions per level, and one for each boss
    cast.ts                # Every character, with a water fact and how to tell when players have met them
    rhymes.ts              # The rhymes on the road signs, each with the fact it goes by
    states.ts              # What the bonus runs say about ice and steam
  hooks/
    useGameProgress.ts     # localStorage persistence
    useScores.ts           # Session scoring state
    useMeetings.ts         # Adds whoever turns up in a level to the cast
    useSpriteImage.ts      # Loads generated sprites for the menus
    useEveryThumb.ts       # Lets a second finger press buttons while the first one rests on the screen
    useMenuKeys.ts         # Arrow keys, Space and Escape in the menus
    useAwake.ts            # Keeps the screen on during the films
    useScreenName.ts       # Names the browser tab after the screen
    useMenuSounds.ts       # Clicks for buttons and links
  settings.ts              # Whether sound and music are on
  storage.ts               # What the browser keeps, or this visit if it won't
  latestVersion.ts         # Loads a new version of the game on the title screen
  types/
    index.ts               # TypeScript interfaces
  assets/
    lettering.woff         # The game's own alphabet, made by the script below
lettering/
  make.mjs                 # Makes a font of src/art/alphabet.ts: node lettering/make.mjs
offline/
  plugin.ts                # Adds the worker below to the build, with a list of files to save
  sw.js                    # Saves the game in the browser, so that it opens without a connection
public/
  favicon.svg              # Tab icon
  manifest.webmanifest     # Lets phones install the game and open it full screen
  icon-*.png               # Its icons
  apple-touch-icon.png     # Home screen icon on iPhones
  link-preview.png         # Picture shown when the site is shared
```

## Gameplay

### The Opening

Every time the game is loaded, it first asks whether to play a 90-second film or skip it: the night the water stopped, and how the last drop in town set out to open the valves again. Either way, the title screen comes next, even if a level was loaded. The film can also be skipped at any time while it plays, with **Skip** or Escape, and seen again with **Replay opening** on the title screen. Players who have asked their device for less movement see a steadier version.

### The Ending

Clearing the last level leads to a film of 76 seconds: the water comes back, the bosses are all doing fine, and Willie goes once around the water cycle, from steam to rain to somebody's tap. It counts the player's own questions, jumps and bumps, and every rubber duck they have caught walks by. It can be skipped like the opening, and it leads to the title screen, too. From then on, the title screen has **See the ending**, and **Your trip**, which adds everything up, with everybody Willie has helped there to see it.

### Controls

- **Keyboard:** Press `SPACE`, `W` or the up arrow to jump
- **Mouse/Touch:** Click or tap to jump
- **Pause:** Press `Esc`, or use the button at the top left. The game also pauses when you switch tabs or windows, or leave full screen.
- **Menus:** Arrow keys move between choices, `Enter` or `SPACE` picks one, `Esc` goes back
- **Questions:** `A` to `D`, or `1` to `4`, pick an answer

A jump asked for just before landing still counts.

### Stops

**Play** opens the map of the town. Choosing a stop there opens its own map, and choosing a level there starts it. The button in the corner always leads one step back up.

Everything opens in order. A level opens once the one before it is cleared, a stop once the one before it is complete, and a bonus run once level 5 of its stop is cleared. Levels and stops that aren't open yet show a lock. Stops used to be open from the start, so levels cleared back then stay open.

Each stop introduces new mechanics. Levels 1-5 have score targets (100-500 pts); Level 6 is a bonus with no objective. Clearing levels 1-5 completes a stop, and completing all five leads to the ending.

| Stop | Name | Mechanic |
|-----|-------|----------|
| 1 | Drip Training | Single jump, hydrants, water meters and tree roots |
| 2 | Double Splash | Double jump unlocked, trickier questions |
| 3 | Current Affairs | Double jump, faster start, denser obstacles |
| 4 | Meter Madness | Paired water meters at coordinated heights |
| 5 | Jet-Willie | Water jet truck, lane-switching (foreground/background) |

The code calls a stop a `day`, because there is one for every day of Drinking Water Week. Saved progress depends on it: level 34 is the fourth level of the third stop.

### Levels at a Stop

The weather builds up through each stop, and every level has its own mix of obstacles and sets off a little faster than the one before.

| Level | Weather |
|-------|---------|
| 1 Drip Start | Clear |
| 2 Puddle Jump | Puddles that splash |
| 3 Stream Run | Low sun and quick clouds |
| 4 Rapids | Overcast |
| 5 Waterfall | Rain |
| 6 Free Flow | Clear again, with puddles |

The table of characters at the top of `src/data/levels.ts` sets all of this. The title screen and the maps of the stops have the same weather as the level the player has reached or is choosing. The rain isn't drawn for players who have asked their device for less motion.

### Bonus Runs

Two of the bonus runs change what Willie is made of. None of this happens on levels with a target.

- **Drip Training:** he is frozen in a block of ice. Pressing jump in mid-air drops him straight back down.
- **Double Splash:** he has turned to steam. He floats, with up to three extra puffs in mid-air, which he gets back when he lands.

`STATES` in `src/game/objects/Player.ts` sets how he moves. A single jump still has to clear the widest row of hydrants, so run the tests after changing it.

### Bosses

A boss waits at the end of every stop, at 400 points in level 5. The score stops there, and the last 100 points come from helping him three times. Each is a water problem that people can do something about.

| Stop | Boss | What he does | What Willie does |
| :--- | :--- | :--- | :--- |
| Drip Training | **Drippy**, a leaky faucet | Shakes drips out of his spout | Hops over them, then lands on his handle to tighten it |
| Double Splash | **The Murk**, a heap of cloudy water | Sends short and long waves | Jumps or double jumps them, then lands on the plunger of a machine that clumps, sinks and filters the dirt |
| Current Affairs | **Al G. Bloom**, algae in a pond | Eats every leaf that blows past | Catches the leaves and hops over the bags, until Al has nothing left to grow on |
| Meter Madness | **The Phantom Flusher**, a toilet that runs at night | Drops heaps of water meters | Follows the dyed water over or under them, then lands on his lid |
| Jet-Willie | **Big Greasy**, a lump of grease and wipes | Rolls lumps down both lanes | Dodges them, then drives into his lane to wash him away |

Before the first round, the player is shown how it is done. Nobody can lose: after a bump the boss giggles, and the round starts again a little slower and with less to it. These bumps only count toward the total in **Your trip**. Whoever jumps right over the thing to land on gets another go. Bosses are helped in the end, not beaten, and the question afterwards is about the problem the player has just helped with. Anyone with only the question left doesn't meet the boss again.

`ROUNDS` in each boss's file in `src/game/objects/` sets the speed of the rounds and what happens in them. The tests play every fight from start to finish and check that the jumps leave room for error, so run them after changing it. `BOSSES` in `src/data/levels.ts` says which level has which boss.

### Runaway Rubber Ducks

Every level with a target hides one rubber duck in a soap bubble, 25 in all. Willie catches it by jumping at it, or by driving into it in the right lane at Jet-Willie. It is saved at once, whatever becomes of the run, and never comes back to that level. A duck he misses tries again 100 points later. A caught duck sits beside its level's valve on the map, and the town map shows one at every stop whose five have all been caught. They line up in the ending and in **Your trip**.

Caught ducks follow Willie through every level, and copy each jump a moment later. There isn't much room behind him, so they climb on top of each other: all 25 make a wobbly stack taller than he is. A bump that ends the run knocks them over. At Jet-Willie they run after the truck, and change lanes with it. They are only for show and never touch anything.

A duck always takes the place of an obstacle, so jumping at one never lands Willie on anything.

### Leaky Taps

From the second level of a stop, a tap beside the path sometimes drips in time with the music. Landing on its handle shuts it off, and Willie springs up again. Running past it does no harm. Like a duck, a tap takes the place of an obstacle, and none turn up once a bonus run gets too fast to land on one safely. Jet-Willie has none, because a truck can't land on a handle.

**Your trip** adds up what they would have wasted in a year. It uses the figure from one of the trivia facts, that a faucet dripping once a second wastes more than 3,000 gallons a year. `src/data/taps.ts` says which one.

### Names and Grudges

Everything in Willie's way has a name, listed in `src/data/hydrants.ts`. After a bump, the card says who got him and keeps the score, such as "Gus 7, Willie 0". Until Willie clears that level, Gus looks smug whenever he turns up in it. Clearing it gives Willie a point, and Gus sulks on the card.

### Small Surprises

- Hydrants look fierce, but gulp and lose their lids when Willie jumps over them.
- Four signs along the road spell out a rhyme. Each rhyme says the same as one of the trivia facts, noted in `src/data/rhymes.ts`.
- Every jump plays a note of the chord the band is playing. Landing right on the beat gets a cymbal, and a flower comes up beside the path.
- Now and then the bird is a goose, a periscope comes up in the creek, or a snowplow goes by.
- Two of the vehicles come back past the camera. They wait until they wouldn't hide anything that Willie is about to jump over, and stay away from upright phones.
- Willie, the sun, the water tower, the hydrant and the truck on the title screen can be poked.

They are drawn after a level has started, so that it doesn't take longer to load. Until one is ready it doesn't turn up. Lids, periscopes, birds and vehicles close to the camera stay away for players who have asked their device for less motion.

### Speed and Checkpoints

Levels speed up as the score rises, up to a top speed set for each stop. The settings in `src/data/levels.ts` were tuned in a simulation so that every stop can be cleared with some room for error, so check any change to them by playing the later levels.

Levels with a target above 100 have a checkpoint every 100 points, shown as valves on the gauge. After a bump, the run carries on from the last one. Bonus runs are a single attempt, without checkpoints.

### Trivia

When Willie reaches a level's score target he runs to a stop and asks a water trivia question. Players can take as long and guess as often as they like. A wrong guess is crossed off, and the right one clears the level, unlocks the next one and comes with a short explanation. Anyone who leaves before answering comes back to the question, not to the start of the level. `src/data/trivia.ts` lists where the answers were checked.

Every level has three questions, and each boss's level has a fourth about him that comes first, which makes 80 in all. Playing a cleared level again asks one the player hasn't answered yet. The answers collect on the **Water facts** page, which opens from the title screen once there is one to show.

### The Cast

**The cast** on the title screen has a card for everybody there is to meet, with a short fact about what each of them has to do with water. There are 31, and the last five are the bosses. All of the cards can be read from the start, but until a character has come into the picture during a level, their own picture is only a silhouette. Willie is there from the start. A boss looks better once he has been helped.

Whoever is met is saved at once. Players from before the cast existed start with everybody they must have seen on the levels they have played, and with the boss and whatever is in the way on those they have cleared. Birds and the periscope stay away for players who have asked their device for less motion, so the page leaves those out until they have been met.

`src/data/cast.ts` lists the characters, with the source of every fact. Whatever Willie runs into goes by its name from `src/data/hydrants.ts`, so each group of hydrants has a card of its own. Something new in Willie's way or on the road only needs an entry there. Anything else also has to be added to `lookAround()` in `PlayScene.ts`.

### Playing Offline

After the first visit the game opens without a connection. A new version is used straight away if there is a connection, and is saved for offline once every open copy of the old one is closed. This only works in a build, so try it with `npm run build` and `npm run preview`, not `npm run dev`.

### New Versions

A page that is left open keeps running the version it was opened with. So whenever the player changes screens or comes back to the page, the game looks for a newer version, and loads it once they are on the title screen. It never does that during a level, in full screen, after the player has pressed something, while a sign is open, or while there is progress that the browser won't keep. Afterwards they are back on the title screen, without being asked about the opening again. Like playing offline, this only works in a build.

### Starting Again

Progress is kept in the browser, and every open tab shares it. If the browser won't keep anything, such as in some private windows, it lasts until the page is closed. To start again, such as on a shared computer, open **Settings** on the title screen and hold down **Hold to reset progress** until it fills up. That hides the cast again too. Letting go early changes nothing. How long it takes is set in `src/components/ui/HoldButton.tsx`.

### Jet-Willie Lane Mechanic

Jet-Willie, the last stop, plays differently from the others. Instead of jumping over obstacles, each jump **switches Willie between foreground and background lanes**. Obstacles spawn randomly in either lane, and only obstacles in your current lane can hurt you.

## Architecture

The game uses a hybrid React + Phaser architecture:

- **React** handles routing, UI overlays (HUD, game over, trivia), and state persistence
- **Phaser** handles rendering, physics, input, and gameplay logic
- **Event bridge** (`gameEventEmitter`) connects the two — React emits `RESTART`, `PAUSE`, `RESUME`, `TRIVIA_ANSWERED`; Phaser emits `LOAD_PROGRESS`, `GAME_STARTED`, `SCORE_CHANGED`, `DUCK_CAUGHT`, `TAP_AHEAD`, `TAP_FIXED`, `BOSS_CHANGED`, `BUMPED`, `CHARACTER_SEEN`, `PLAYER_DIED`, `OBJECTIVE_REACHED`
- **`pendingLevelId`** tells each new game which level to start with. Every level gets a game of its own

### Sound and Music

There are no sound files. Songs are written as text in `src/audio/songs.ts` and played live by small synthesizers, so a tune can be changed by editing its notes.

- The songs are for a small hot-jazz band of the 1930s. Each stop has its own: a bandshell rag, a dance number in pairs of notes, a stomp by the creek, a prowl downtown with ticking meters, and a fast finale with tom-toms for the truck. The menus share an easy foxtrot. The bosses share a tune, with another instrument in the lead for each.
- Trees, benches and water towers bob to the beat of whichever song is playing.
- Parts marked `from` join in as the score nears its target, and the tempo rises by up to 12%.
- Rain is heard behind the music on rainy levels, even with the music turned off.
- Whenever water or a sign covers the game, the music and the rain are muffled as if under water.
- Fanfares, and the sad trombone after a bump, are tuned to the key of the song that is playing.
- Browsers only allow sound once the player has pressed something, which the choice before the opening takes care of.

### The Films

The opening and the ending aren't videos. They are drawn live from the game's own sprites, and every frame depends on nothing but the time, so `film(stage, t)` in `src/opening/shots.ts` can show any moment of the opening. In `src/ending/shots.ts`, `filmFor(ducks)` does the same for the ending.

- The music has 96 beats a minute, or 192 once Willie starts running, and every cut falls on a beat. Change times in the film's `script.ts`, which the pictures, the music and the sounds all share.
- A film follows the clock of the music, so the two can't drift apart.
- It starts once the sprites for its first half are ready. The rest are drawn while it plays.
- Sprites are kept on the graphics card. A device that still can't keep up gets a picture with fewer pixels.

### Canvas Sizing

Levels are laid out in game units: a 1000x340 play area at the first four stops, and 1200x420 at the last for the larger Jet-Willie sprite. The picture is 60 units taller than the play area, to show the ground in front of Willie. On high-resolution screens the canvas holds two pixels per unit and the camera scales everything up, so the art stays sharp while positions, speeds and hitboxes stay the same.

The game fills the window on every device. The canvas takes the window's shape and shows more sky and ground around the same play area.

On a phone held upright the full width would make Willie tiny, so the view starts closer. It moves back every 200 points as the level speeds up, and always leaves at least 0.7 seconds to see something coming until the whole width is in view. `viewWidth` in `src/game/layout.ts` works this out. The room below the path, where a thumb would rest, shows the water main that runs under the town.

## License

Internal project — City of Bloomington, MN.
