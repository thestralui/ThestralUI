import type { ReactNode } from 'react'
import { View } from 'thestralui'
import { isAndroid } from 'thestralui/styling'

// Android exposes only the focused window. Move the existing readings into
// the dialog backdrop without changing the sheet height or intercepting taps.
export function sheetReadings(open: boolean, readings: ReactNode) {
  if (!isAndroid || !open) return { screen: readings, overlay: null }
  return {
    screen: null,
    overlay: (
      <View position="absolute" bottom={0} pointerEvents="none">
        {readings}
      </View>
    ),
  }
}
