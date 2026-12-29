export interface GestureHandlerConfig {
  /** use RNGH for press events on ThestralUI components (default: true) */
  pressEvents?: boolean
  /** use RNGH for Sheet drag gestures (default: true) */
  sheet?: boolean
}

interface GestureBinding {
  enabled: boolean
  Gesture: unknown
  GestureDetector: unknown
  ScrollView: unknown
  RootView: unknown
}

export function createGestureHandler(
  config: GestureHandlerConfig
): { press: GestureBinding; sheet: GestureBinding } | undefined {
  try {
    const {
      Gesture,
      GestureDetector,
      ScrollView,
      LegacyScrollView,
      GestureHandlerRootView,
    } = require('react-native-gesture-handler')
    if (!Gesture || !GestureDetector) return
    const shared = { Gesture, GestureDetector, RootView: GestureHandlerRootView || null }
    return {
      press: {
        ...shared,
        enabled: config.pressEvents !== false,
        ScrollView: ScrollView || null,
      },
      sheet: {
        ...shared,
        enabled: config.sheet !== false,
        // The pan relationship needs the legacy wrapper, called ScrollView in v2.
        ScrollView: LegacyScrollView || ScrollView || null,
      },
    }
  } catch {
    return
  }
}
