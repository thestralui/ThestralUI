import { nativeControlView } from '@thestralui/native'
import { getNativeCapabilities } from '@thestralui/web'
import { processColor } from 'react-native'
import { renderSystemSymbol } from './createSystemSymbol'
import type { SystemSymbolProps } from './systemSymbolTypes'

const SymbolHost = nativeControlView('SystemSymbol')

export function SystemSymbol(
  props: SystemSymbolProps & { testID?: string; fitToFrame?: boolean }
) {
  return renderSystemSymbol(
    SymbolHost,
    getNativeCapabilities().platform === 'android',
    (color) => processColor(color),
    props
  )
}
