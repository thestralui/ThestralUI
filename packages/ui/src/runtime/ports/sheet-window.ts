import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '@thestralui/contracts/environment/insets'

export let sheetWindow: (
  size: {
    height: number
    width: number
    scale: number
  },
  frame: SafeAreaFrame | null | undefined,
  insets: SafeAreaInsets | null | undefined,
  screenHeight: number,
  edgeToEdge: () => boolean | undefined
) => {
  bars: number
  dialogHeight: number
}

export function bindSheetWindow(host: { sheetWindow: typeof sheetWindow }) {
  ;({ sheetWindow } = host)
}
