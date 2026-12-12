import { AccessibilityInfo, Platform } from 'react-native'
import {
  makePreferenceStore,
  type HapticFeedback,
  type SystemPreferences,
} from './appearanceModel'

type AppearanceModule = {
  getSettings(): Promise<SystemPreferences>
  feedback(kind: HapticFeedback): Promise<void>
  addListener(
    event: 'settingsChanged',
    callback: (value: SystemPreferences) => void
  ): { remove(): void }
}
const modules = (globalThis as any).expo?.modules
const appearance = modules?.ThestralAppearance as AppearanceModule | undefined
export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'

export function performHaptic(kind: HapticFeedback) {
  const host = Platform.OS === 'ios' ? appearance : modules?.ThestralMaterial
  void host?.feedback?.(kind)
}

export const useSystemPreferences = makePreferenceStore((receive) => {
  let alive = true
  if (appearance) {
    let observed = false
    const subscription = appearance.addListener('settingsChanged', (settings) => {
      observed = true
      if (alive) receive(settings)
    })
    void appearance.getSettings().then((settings) => {
      if (alive && !observed) receive(settings)
    })
    return () => {
      alive = false
      subscription.remove()
    }
  }
  function follow(
    key: keyof SystemPreferences,
    event:
      | 'reduceMotionChanged'
      | 'highTextContrastChanged'
      | 'darkerSystemColorsChanged'
      | 'boldTextChanged'
      | 'reduceTransparencyChanged',
    read: () => Promise<boolean>
  ) {
    let observed = false
    const sub = AccessibilityInfo.addEventListener(event, (state: boolean) => {
      observed = true
      if (alive) receive({ [key]: state })
    })
    void read().then((state) => {
      if (alive && !observed) receive({ [key]: state })
    })
    return sub
  }
  const subs = [
    follow('reduceMotion', 'reduceMotionChanged', () =>
      AccessibilityInfo.isReduceMotionEnabled()
    ),
  ]
  if (Platform.OS === 'android')
    subs.push(
      follow('increaseContrast', 'highTextContrastChanged', () =>
        AccessibilityInfo.isHighTextContrastEnabled()
      )
    )
  if (Platform.OS === 'ios')
    subs.push(
      follow('increaseContrast', 'darkerSystemColorsChanged', () =>
        AccessibilityInfo.isDarkerSystemColorsEnabled()
      ),
      follow('boldText', 'boldTextChanged', () => AccessibilityInfo.isBoldTextEnabled()),
      follow('reduceTransparency', 'reduceTransparencyChanged', () =>
        AccessibilityInfo.isReduceTransparencyEnabled()
      )
    )
  return () => {
    alive = false
    subs.forEach((sub) => sub.remove())
  }
})
