import type { State } from '../types'

/** What has become of Willie on the two bonus runs that he doesn't spend as a drop. */
export const STATE_INFO: Record<State, { news: string; tip: string }> = {
  ice: { news: 'Willie has frozen solid.', tip: 'Jump again in mid-air to drop like a brick' },
  steam: { news: 'Willie has turned to steam.', tip: 'Jump again in mid-air to float on, up to three times' },
}
