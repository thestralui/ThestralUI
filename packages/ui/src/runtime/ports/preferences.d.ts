import type { PreferenceUpdate } from '../../../../contracts/src/environment/preferences'

export function observePreferences(receive: PreferenceUpdate): () => void
