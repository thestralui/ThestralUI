import type { PreferenceUpdate } from '@thestralui/contracts/environment/preferences'

export let observePreferences: (receive: PreferenceUpdate) => () => void

export function bindPreferences(host: { observePreferences: typeof observePreferences }) {
  ;({ observePreferences } = host)
}
