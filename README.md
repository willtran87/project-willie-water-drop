# Willie Water Drop

An educational side-scrolling runner game built to celebrate [Drinking Water Week](https://www.awwa.org/communications-and-outreach/drinking-water-week/). Players guide Willie the Water Drop through 30 levels across 5 days, dodging obstacles and answering water conservation trivia.

**Play in your browser:** [https://willtran87.github.io/project-willie-water-drop/](https://willtran87.github.io/project-willie-water-drop/)

Originally created for the City of Bloomington, MN as a Water Week engagement tool.

![Willie Water Drop title screen, with Willie running along a park path past a bandshell and the Bloomington water tower](docs/screenshots/title.png)

| Level Map | Runner Gameplay |
| :---: | :---: |
| ![Willie Water Drop level map showing Day 1, Drip Training, as six valves on a water main with water let through the first two](docs/screenshots/levels.png) | ![Willie Water Drop Day 1 gameplay, with Willie jumping over a fire hydrant](docs/screenshots/gameplay.png) |
| *5 themed days and 30 levels with progressive mechanics* | *Dodge hydrants and water meters to hit the score target* |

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
    palette.ts             # The muted inks each day's landscape is printed in
    noise.ts               # Seeded randomness
    willie.ts              # Willie's poses and run cycle
    vehicles.ts            # Jet truck, vans and pickup
    obstacles.ts           # Hydrants, water meters, root ball, traffic cone
    scenery.ts             # Trees, clouds, water towers, street furniture
    landmarks.ts           # Each day's landmark, street lamps and headlights
    places.ts              # Which trees, buildings and hills each day has
    backdrop.ts            # Sky, hills, town, river, road and ground for each day
    sprites.ts             # List of sprites by name
    canvas.ts              # Turns sprites into images for Phaser and React
  game/
    textures.ts            # Registers a level's sprites and animations with Phaser
    layout.ts              # Picture size and shape, and sharper drawing on high-resolution screens
    config.ts              # Phaser game configuration
    events.ts              # React <-> Phaser event bridge
    sound.ts               # Whether sound is on
    timing.ts              # Refresh-rate independent movement
    scenes/
      PreloadScene.ts      # Audio loading and sprite drawing
      PlayScene.ts         # Main gameplay loop
    objects/
      Player.ts            # Willie / Jet-Willie sprite and physics
      Obstacle.ts          # Pooled obstacle sprites
      ObstacleSpawner.ts   # Spawn timing and placement logic
  components/
    game/
      PhaserGame.tsx       # Phaser lifecycle wrapper
      LevelIntro.tsx       # Water over the screen while a level loads
      HudOverlay.tsx       # Score meter, gauge, pause button and hints
      PauseMenu.tsx        # Keep running, start over, leave, sound
      GameOverOverlay.tsx  # Death screen
      TriviaModal.tsx      # Trivia question UI
      LevelClearedOverlay.tsx # Win screen and next level
    ui/
      Water.tsx            # Water that rises and drains between screens
      Sign.tsx             # Panel for menus, questions and results
      Gauge.tsx            # Pipe that fills with water
      LevelStop.tsx        # One level's valve on the day's water main
      icons.tsx            # Button icons
      Sprite.tsx           # Generated sprite as an image
      Scene.tsx            # A day's landscape for the menus, still or moving
  pages/
    TitlePage.tsx          # Title screen and main menu
    LevelSelectPage.tsx    # Level map for each day
    GamePage.tsx           # Game + HUD + modals
    NotFoundPage.tsx       # Unknown addresses and level numbers
  data/
    days.ts                # Title, story and tips for each day
    levels.ts              # 30 level configurations
    trivia.ts              # Trivia questions per level
  hooks/
    useGameProgress.ts     # localStorage persistence
    useScores.ts           # Session scoring state
    useSpriteImage.ts      # Loads generated sprites for the menus
    useMenuKeys.ts         # Arrow keys, Space and Escape in the menus
  types/
    index.ts               # TypeScript interfaces
public/
  favicon.svg              # Tab icon
  apple-touch-icon.png     # Home screen icon on phones
  link-preview.png         # Picture shown when the site is shared
  assets/
    sprites/               # Character and obstacle spritesheets
    environment/           # Ground, clouds, trees, etc.
    audio/                 # Jump, hit, reach sound effects
    ui/                    # Game over, restart, etc.
```

## Gameplay

### Controls

- **Keyboard:** Press `SPACE` to jump
- **Mouse/Touch:** Click or tap to jump
- **Pause:** Press `Esc`, or use the button at the top left. The game also pauses when you switch tabs.
- **Menus:** Arrow keys move between choices, `Enter` or `SPACE` picks one, `Esc` goes back

### Day Progression

Each day introduces new mechanics. Levels 1-5 have score targets (400-2000 pts); Level 6 is a bonus with no objective.

| Day | Theme | Mechanic |
|-----|-------|----------|
| 1 | Drip Training | Single jump, hydrants + water meters |
| 2 | Double Splash | Double jump unlocked, 4 trivia choices |
| 3 | Current Affairs | Double jump, denser obstacles |
| 4 | Meter Madness | Paired water meters at coordinated heights |
| 5 | Jet-Willie | Water jet truck, lane-switching (foreground/background) |

### Trivia

When Willie reaches a level's score target he runs to a stop and asks a water conservation trivia question. Answer correctly to clear the level and unlock the next one. Answering incorrectly resets the level.

### Day 5 Lane Mechanic

Day 5 plays differently from Days 1-4. Instead of jumping over obstacles, each jump **switches Willie between foreground and background lanes**. Obstacles spawn randomly in either lane, and only obstacles in your current lane can hurt you.

## Architecture

The game uses a hybrid React + Phaser architecture:

- **React** handles routing, UI overlays (HUD, game over, trivia), and state persistence
- **Phaser** handles rendering, physics, input, and gameplay logic
- **Event bridge** (`gameEventEmitter`) connects the two — React emits `START_LEVEL`, `RESTART`, `PAUSE`, `RESUME`, `MUTE`, `TRIVIA_ANSWERED`; Phaser emits `LOAD_PROGRESS`, `SCORE_CHANGED`, `PLAYER_DIED`, `OBJECTIVE_REACHED`
- **`pendingLevelId`** resolves the race condition between React's useEffect timing and Phaser's scene lifecycle

### Canvas Sizing

Levels are laid out in game units: a 1000x340 play area on Days 1-4, and 1200x420 on Day 5 for the larger Jet-Willie sprite. The picture is 60 units taller than the play area, to show the ground in front of Willie. On high-resolution screens the canvas holds two pixels per unit and the camera scales everything up, so the art stays sharp while positions, speeds and hitboxes stay the same.

The game fills the window on every device. The canvas takes the window's shape and shows more sky and ground around the same play area, so levels play the same on every screen.

## License

Internal project — City of Bloomington, MN.
