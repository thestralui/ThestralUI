import { getBrowserWindow } from './browserMedia'
import type {
  SystemPreferences,
  PreferenceUpdate,
} from '../../../../contracts/src/environment/preferences'

export function observePreferences(receive: PreferenceUpdate) {
  const browser = getBrowserWindow()
  if (!browser?.matchMedia) return () => {}
  const queries: Partial<Record<keyof SystemPreferences, string>> = {
    reduceMotion: '(prefers-reduced-motion: reduce)',
    reduceTransparency: '(prefers-reduced-transparency: reduce)',
    increaseContrast: '(prefers-contrast: more)',
    differentiateWithoutColor: '(forced-colors: active)',
  }
  const cleanups = Object.entries(queries).map(([key, query]) => {
    const media = browser.matchMedia(query)
    const update = () => receive({ [key]: media.matches })
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  })
  return () => cleanups.forEach((cleanup) => cleanup())
}
