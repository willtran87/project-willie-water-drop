import Phaser from 'phaser'

export const GameEvents = {
  // Phaser -> React
  LOAD_PROGRESS: 'load-progress',
  SCORE_CHANGED: 'score-changed',
  OBJECTIVE_REACHED: 'objective-reached',
  PLAYER_DIED: 'player-died',
  GAME_STARTED: 'game-started',
  DUCK_CAUGHT: 'duck-caught',
  BOSS_CHANGED: 'boss-changed',
  BUMPED: 'bumped',
  CHARACTER_SEEN: 'character-seen',
  TAP_AHEAD: 'tap-ahead',
  TAP_FIXED: 'tap-fixed',

  // React -> Phaser
  RESTART: 'restart',
  TRIVIA_ANSWERED: 'trivia-answered',
  PAUSE: 'pause',
  RESUME: 'resume',
} as const

export const gameEventEmitter = new Phaser.Events.EventEmitter()

// The level that the next game to be created starts with. There is no event for this,
// because the game of the level before is still there to hear it.
export let pendingLevelId: number | null = null
/** The score it starts from. */
export let pendingScore = 0
export function setPendingLevel(id: number | null, score = 0) {
  pendingLevelId = id
  pendingScore = score
}
