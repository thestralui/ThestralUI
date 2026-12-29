import type { ComponentType } from 'react'
import type { FormSheetProps } from 'react-native-screens/experimental'

export type FormSheetHost = ComponentType<
  FormSheetProps & { skipNextAnimation?: boolean }
>

// Older screens builds can expose the experimental entry without FormSheet.
// The sheet owner decides whether a missing view is a required control failure.
export function loadFormSheet(): { Host?: FormSheetHost } | { failure: string } {
  // Keep the optional dependency directly inside a try for Metro.
  try {
    return { Host: require('react-native-screens/experimental').FormSheet }
  } catch (error) {
    return { failure: 'Unable to load react-native-screens FormSheet: ' + String(error) }
  }
}
