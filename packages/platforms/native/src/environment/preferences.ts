import type {
  PreferenceUpdate,
  SystemPreferences,
} from '../../../../contracts/src/environment/preferences'

type Setting =
  | 'reduceMotionChanged'
  | 'highTextContrastChanged'
  | 'darkerSystemColorsChanged'
  | 'boldTextChanged'
  | 'reduceTransparencyChanged'
type Subscription = { remove(): void }
type Accessibility = {
  addEventListener(event: Setting, receive: (enabled: boolean) => void): Subscription
  isReduceMotionEnabled(): Promise<boolean>
  isHighTextContrastEnabled(): Promise<boolean>
  isDarkerSystemColorsEnabled(): Promise<boolean>
  isBoldTextEnabled(): Promise<boolean>
  isReduceTransparencyEnabled(): Promise<boolean>
}
type AppearanceModule = {
  getSettings(): Promise<SystemPreferences>
  addListener(
    event: 'settingsChanged',
    callback: (value: SystemPreferences) => void
  ): Subscription
}
interface Modules {
  ThestralAppearance?: AppearanceModule
  ThestralMaterial?: {
    isBoldTextEnabled?(): boolean
    addListener(
      event: 'boldTextChanged',
      callback: (value: { enabled: boolean }) => void
    ): Subscription
  }
}

export function observePreferences(
  receive: PreferenceUpdate,
  { platform, modules }: { platform: string; modules: Modules },
  readAccessibility: () => Accessibility,
  observeMaterialTransparency: (
    receive: (value: boolean) => void
  ) => (() => void) | undefined
) {
  const appearance = platform === 'ios' ? modules.ThestralAppearance : undefined

  let alive = true
  if (appearance) {
    let observed = false
    const subscription = appearance.addListener('settingsChanged', (settings) => {
      observed = true
      if (alive) receive(settings)
    })
    void appearance.getSettings().then(
      (settings) => {
        if (alive && !observed) receive(settings)
      },
      () => {}
    )
    return () => {
      alive = false
      subscription.remove()
    }
  }
  const AccessibilityInfo = readAccessibility()
  function follow(
    key: keyof SystemPreferences,
    event: Setting,
    read: () => Promise<boolean>
  ) {
    let observed = false
    const sub = AccessibilityInfo.addEventListener(event, (state: boolean) => {
      observed = true
      if (alive) receive({ [key]: state })
    })
    // A native read can reject during activity replacement. Keep the
    // subscription alive so its next event can supply the missing value.
    void read().then(
      (state) => {
        if (alive && !observed) receive({ [key]: state })
      },
      () => {}
    )
    return sub
  }
  const subs = [
    follow('reduceMotion', 'reduceMotionChanged', () =>
      AccessibilityInfo.isReduceMotionEnabled()
    ),
  ]
  const stopMaterial = observeMaterialTransparency((reduceTransparency) =>
    receive({ reduceTransparency })
  )
  const material = modules.ThestralMaterial
  let bold: Subscription | undefined
  if (platform === 'android' && material?.isBoldTextEnabled) {
    bold = material.addListener('boldTextChanged', ({ enabled }) => {
      if (alive) receive({ boldText: enabled })
    })
    receive({ boldText: material.isBoldTextEnabled() })
  }
  if (platform === 'android')
    subs.push(
      follow('increaseContrast', 'highTextContrastChanged', () =>
        AccessibilityInfo.isHighTextContrastEnabled()
      )
    )
  if (platform === 'ios')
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
    bold?.remove()
    stopMaterial?.()
    subs.forEach((sub) => sub.remove())
  }
}
