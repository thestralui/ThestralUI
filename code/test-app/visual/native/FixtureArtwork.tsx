import { requireNativeView } from 'expo'
import {
  Platform,
  type ColorValue,
  type ProcessedColorValue,
  type ViewProps,
} from 'react-native'

type ArtworkProps = ViewProps & {
  kind: 'book' | 'clock' | 'option' | 'caption' | 'station' | 'swipe'
  text: string
  ink?: ColorValue
  bookColor?: string
  ruleColor?: string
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
