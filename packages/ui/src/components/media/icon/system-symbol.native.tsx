import { nativeControlView } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { processColor } from '../../../styling/ports/native-host'
import { renderSystemSymbol } from '../../../runtime/ports/symbol'
import type { SystemSymbolProps } from './system-symbol-types'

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
