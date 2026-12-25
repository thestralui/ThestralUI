import { requireNativeView } from 'expo'
import { useEffect, useState } from 'react'
import {
  Platform,
  type ColorValue,
  type ProcessedColorValue,
  type ViewProps,
} from 'react-native'

type ArtworkProps = ViewProps & {
  kind:
    | 'book'
    | 'bookTitle'
    | 'clock'
    | 'clockText'
    | 'paneTitle'
    | 'option'
    | 'caption'
    | 'station'
    | 'swipe'
  text: string
  ink?: ColorValue
  bookColor?: string
  ruleColor?: string
}

// The UIKit sample installs the material 220 ms after laying out the clock.
// Give the compositor the same opportunity to sample the finished background.
export function useClockBackdrop() {
  const [laidOut, setLaidOut] = useState(false)
  const [ready, setReady] = useState(Platform.OS !== 'ios')
  useEffect(() => {
    if (!laidOut || ready) return
    const timer = setTimeout(() => setReady(true), 220)
    return () => clearTimeout(timer)
  }, [laidOut, ready])
  return { ready, onLayout: () => setLaidOut(true) }
}

export const FixtureArtwork =
  Platform.OS === 'ios'
    ? requireNativeView<ArtworkProps>('VisualFixtures', 'FixtureArtworkView')
    : null

export const FixtureScrollBackground =
  Platform.OS === 'ios'
    ? requireNativeView<ViewProps & { color: string }>(
        'VisualFixtures',
        'FixtureScrollBackground'
      )
    : null

type MaterialLabelProps = ViewProps & {
  text: string
  selectable: boolean
  ink?: ProcessedColorValue | null
  size: number
  align?: 'start' | 'center' | 'end'
  fontFamily?: string
  onIntrinsicSize?: (event: { nativeEvent: { width: number; height: number } }) => void
}

export const MaterialLabel =
  Platform.OS === 'android'
    ? requireNativeView<MaterialLabelProps>(
        'ThestralMaterialControls',
        'MaterialSelectableTextView'
      )
    : null

export const MaterialBookRow =
  Platform.OS === 'android'
    ? requireNativeView<ViewProps & { text: string; bookColor: string }>(
        'VisualFixtures',
        'BookRowView'
      )
    : null
