import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '../../../../contracts/src/environment/insets'

export function sheetWindow(
  size: {
    height: number
    width: number
    scale: number
  },
  frame: SafeAreaFrame | null | undefined,
  insets: SafeAreaInsets | null | undefined,
  screenHeight: number,
  edgeToEdge: () => boolean | undefined
): {
  bars: number
  dialogHeight: number
}
