# Willie Water Drop

An educational side-scrolling runner game built to celebrate [Drinking Water Week](https://www.awwa.org/communications-and-outreach/drinking-water-week/). Players guide Willie the Water Drop through 30 levels across 5 days, dodging obstacles and answering water conservation trivia.

**Play in your browser:** [https://willtran87.github.io/project-willie-water-drop/](https://willtran87.github.io/project-willie-water-drop/)

Originally created for the City of Bloomington, MN as a Water Week engagement tool.

![Willie Water Drop title screen, with Willie running along a park path past a bandshell and the Bloomington water tower](docs/screenshots/title.png)

| Town Map | Day Map | Runner Gameplay |
| :---: | :---: | :---: |
| ![Painted map of Bloomington on a wooden table, with a water main winding through five districts, one for each day](docs/screenshots/levels.png) | ![Painted map of Day 3, Current Affairs, with the water main crossing a creek between six level stops and Willie standing on the third](docs/screenshots/day-map.png) | ![Willie Water Drop Day 1 gameplay, with Willie jumping over a fire hydrant](docs/screenshots/gameplay.png) |
| *5 themed days along one water main* | *30 levels with progressive mechanics* | *Dodge hydrants and water meters to hit the score target* |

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
    palette.ts             # The muted inks each day's landscape is printed in
    noise.ts               # Seeded randomness
    willie.ts              # Willie's poses and run cycle
    vehicles.ts            # Jet truck, vans and pickup, each with a face and a bounce
    obstacles.ts           # Hydrants, water meters, root ball, traffic cone
    scenery.ts             # Trees, clouds, water towers, street furniture
    landmarks.ts           # Each day's landmark, street lamps and headlights
    places.ts              # Which trees, buildings and hills each day has
    sun.ts                 # Faces and moods of the sun, the moon and the water towers
    critters.ts            # Birds, ducks, fireflies and puffs of dust
    maps.ts                # The map of the town, one of each day's part of it, and the way through them
    backdrop.ts            # Sky, hills, town, river, road, ground, puddles and rain for each day
    weather.ts             # How each kind of weather changes the light
    sprites.ts             # List of sprites by name
    sheet.ts               # Draws one sprite, with all its frames, as plain pixels
    canvas.ts              # Turns sprites into images for Phaser and React
    studio.ts              # Shares the drawing between background threads, most urgent first
    worker.ts              # What each of those threads runs
  audio/                   # Every sound is made by code too, with Web Audio
    songs.ts               # The menu theme and a song for each day
    notation.ts            # How songs are written down, bar by bar
    instruments.ts         # Trumpet, clarinet, trombone, piano, banjo, drums, birds...
    effects.ts             # Jumps, splashes, fanfares, buttons and water
    music.ts               # Plays the songs, and builds them up during a level
    mixer.ts               # Loudness, echo and the underwater muffle
  game/
    textures.ts            # Registers a level's sprites and animations with Phaser
    layout.ts              # Picture size and shape, and sharper drawing on high-resolution screens
    config.ts              # Phaser game configuration
    events.ts              # React <-> Phaser event bridge
    timing.ts              # Refresh-rate independent movement
    scenes/
      PreloadScene.ts      # Sprite drawing
      PlayScene.ts         # Main gameplay loop
    objects/
      Player.ts            # Willie / Jet-Willie sprite and physics
      Obstacle.ts          # Pooled obstacle sprites
      ObstacleSpawner.ts   # Spawn timing and placement logic
  components/
    game/
      PhaserGame.tsx       # Phaser lifecycle wrapper
      LevelIntro.tsx       # Title card while a level loads, with Willie running along the filling pipe
      HudOverlay.tsx       # Score meter, gauge, pause button and hints
      PauseMenu.tsx        # Keep running, start over, leave, sound, music and question timer
      ResumeCountdown.tsx  # 3-2-1 after a pause
      GameOverOverlay.tsx  # Death screen
      TriviaModal.tsx      # Trivia question UI
      LevelClearedOverlay.tsx # Win screen and next level, with a celebration for a whole day
    ui/
      Water.tsx            # Water that rises and drains between screens
      Sign.tsx             # Paper card for menus, questions and results, often with a character on top
      Film.tsx             # Grain of old film over every screen, and the paper the menus are painted on
      Gauge.tsx            # Pipe that fills with water, with a valve at each checkpoint
      HydrantSpray.tsx     # Water arching over Willie after a day, and in the ending
      MapSheet.tsx         # A map on the table, with the water main and Willie running along it
      LevelStop.tsx        # One level's valve on the day's water main
      icons.tsx            # Button icons
      SettingButton.tsx    # Turns sound, music or the question timer on and off
      DayTiles.tsx         # The five days as small squares of sky
      Sprite.tsx           # Generated sprite as an image
      Scene.tsx            # A day's landscape for the menus in any weather, still or moving
      whenDrawn.ts         # Waits until the screen's pictures are complete
  pages/
    TitlePage.tsx          # Title screen and main menu
    LevelSelectPage.tsx    # Map of the town, and one for each day
    FactsPage.tsx          # Every water fact the player has found, on slips of paper taped to the table
    GamePage.tsx           # Game + HUD + modals
    lazyGame.ts            # Fetches the game and its engine after the menus
    EndingPage.tsx         # After every level has been cleared
    NotFoundPage.tsx       # Unknown addresses and level numbers
  data/
    days.ts                # Title, story and tips for each day
    levels.ts              # 30 level configurations
    trivia.ts              # Three trivia questions per level, and how long each allows
  hooks/
    useGameProgress.ts     # localStorage persistence
    useScores.ts           # Session scoring state
    useSpriteImage.ts      # Loads generated sprites for the menus
    useMenuKeys.ts         # Arrow keys, Space and Escape in the menus
    useMenuSounds.ts       # Clicks for buttons and links
  settings.ts              # Whether sound, music and the question timer are on
  types/
    index.ts               # TypeScript interfaces
  assets/
    lettering.woff         # The game's own alphabet, made by the script below
lettering/
  make.mjs                 # Draws the alphabet: node lettering/make.mjs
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

### Controls

- **Keyboard:** Press `SPACE`, `W` or the up arrow to jump
- **Mouse/Touch:** Click or tap to jump
- **Pause:** Press `Esc`, or use the button at the top left. The game also pauses when you switch tabs.
- **Menus:** Arrow keys move between choices, `Enter` or `SPACE` picks one, `Esc` goes back
- **Questions:** `A` to `D`, or `1` to `4`, pick an answer

A jump asked for just before landing still counts.

### Day Progression

Each day introduces new mechanics. Levels 1-5 have score targets (400-2000 pts); Level 6 is a bonus with no objective. Clearing levels 1-5 completes a day, and completing all five days leads to the ending.

| Day | Theme | Mechanic |
|-----|-------|----------|
| 1 | Drip Training | Single jump, hydrants + water meters |
| 2 | Double Splash | Double jump unlocked, 4 trivia choices |
| 3 | Current Affairs | Double jump, faster start, denser obstacles |
| 4 | Meter Madness | Paired water meters at coordinated heights |
| 5 | Jet-Willie | Water jet truck, lane-switching (foreground/background) |

### Levels Within a Day

The weather builds up through each day, and every level has its own mix of obstacles and sets off a little faster than the one before.

| Level | Weather |
|-------|---------|
| 1 Drip Start | Clear |
| 2 Puddle Jump | Puddles that splash |
| 3 Stream Run | Low sun and quick clouds |
| 4 Rapids | Overcast |
| 5 Waterfall | Rain |
| 6 Free Flow | Clear again, with puddles |

The table of characters at the top of `src/data/levels.ts` sets all of this. The title screen and the day maps have the same weather as the level the player has reached or is choosing. The rain isn't drawn for players who have asked their device for less motion.

### Speed and Checkpoints

Levels speed up as the score rises, up to a top speed set for each day. The settings in `src/data/levels.ts` were tuned in a simulation so that every day can be cleared with some room for error, so check any change to them by playing the later levels.

Levels with a target above 400 have a checkpoint every 400 points, shown as valves on the gauge. After a bump, the run carries on from the last one. Bonus runs are a single attempt, without checkpoints.

### Trivia

When Willie reaches a level's score target he runs to a stop and asks a water trivia question. Every answer comes with a short explanation. Answer correctly to clear the level and unlock the next one. After a wrong answer, Willie runs the last 400 points again and gets another go, with the answers in different places. `src/data/trivia.ts` lists where the answers were checked.

Every level has three questions, 75 in all. Playing a cleared level again asks one the player hasn't answered yet. The answers collect on the **Water facts** page, which opens from the title screen once there is one to show.

Longer questions allow more time, from 20 to 30 seconds. The timer can be turned off from the question itself or the pause menu, and stays off until it is turned on again.

### Playing Offline

After the first visit the game opens without a connection. A new version is used straight away if there is a connection, and is saved for offline once every open copy of the old one is closed. This only works in a build, so try it with `npm run build` and `npm run preview`, not `npm run dev`.

### Starting Again

Progress is kept in the browser. On a shared computer, **How to play** has an **Erase my progress** link that does so, after asking.

### Day 5 Lane Mechanic

Day 5 plays differently from Days 1-4. Instead of jumping over obstacles, each jump **switches Willie between foreground and background lanes**. Obstacles spawn randomly in either lane, and only obstacles in your current lane can hurt you.

## Architecture

The game uses a hybrid React + Phaser architecture:

- **React** handles routing, UI overlays (HUD, game over, trivia), and state persistence
- **Phaser** handles rendering, physics, input, and gameplay logic
- **Event bridge** (`gameEventEmitter`) connects the two — React emits `START_LEVEL`, `RESTART`, `PAUSE`, `RESUME`, `TRIVIA_ANSWERED`; Phaser emits `LOAD_PROGRESS`, `SCORE_CHANGED`, `PLAYER_DIED`, `OBJECTIVE_REACHED`
- **`pendingLevelId`** resolves the race condition between React's useEffect timing and Phaser's scene lifecycle

### Sound and Music

There are no sound files. Songs are written as text in `src/audio/songs.ts` and played live by small synthesizers, so a tune can be changed by editing its notes.

- The songs are for a small hot-jazz band of the 1930s. Each day has its own: a bandshell rag, a dance number in pairs of notes, a stomp by the creek, a prowl downtown with ticking meters, and a fast finale with tom-toms for the truck. The menus share an easy foxtrot.
- Trees, benches and water towers bob to the beat of whichever song is playing.
- Parts marked `from` join in as the score nears its target, and the tempo rises by up to 12%.
- Rain is heard behind the music on rainy levels, even with the music turned off.
- Whenever water or a sign covers the game, the music and the rain are muffled as if under water.
- Fanfares, and the sad trombone after a bump, are tuned to the key of the song that is playing.
- Browsers only allow sound once the player has pressed something, so the title screen is silent until then.

### Canvas Sizing

Levels are laid out in game units: a 1000x340 play area on Days 1-4, and 1200x420 on Day 5 for the larger Jet-Willie sprite. The picture is 60 units taller than the play area, to show the ground in front of Willie. On high-resolution screens the canvas holds two pixels per unit and the camera scales everything up, so the art stays sharp while positions, speeds and hitboxes stay the same.

The game fills the window on every device. The canvas takes the window's shape and shows more sky and ground around the same play area.

On a phone held upright the full width would make Willie tiny, so the view starts closer. It moves back at checkpoints as the level speeds up, and always leaves at least 0.7 seconds to see something coming until the whole width is in view. `viewWidth` in `src/game/layout.ts` works this out.

## License

Internal project — City of Bloomington, MN.
