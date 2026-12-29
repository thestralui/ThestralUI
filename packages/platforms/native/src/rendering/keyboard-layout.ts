import type { RefObject } from 'react'
import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'

type Origin = { x: number; y: number; windowID: string }
type MeasuredHost = {
  measureInWindow(
    callback: (x: number, y: number, width: number, height: number) => void
  ): void
}
type WindowBridge = { keyboardWindow?(tag: number): Promise<Origin | undefined> }
type WindowMetrics<Host> = {
  android: boolean
  edgeToEdge(): boolean | undefined
  statusBarHeight(): number | null | undefined
  screenHeight(): number
  tag(node: Host): number | null | undefined
  readBridge(): WindowBridge | undefined
}

export function measureKeyboardInset<Host extends MeasuredHost>(
  host: RefObject<Host | null>,
  keyboard: KeyboardMetrics | undefined,
  safeEdge: number,
  {
    revision,
    pending,
    localHeight,
  }: {
    revision: RefObject<number>
    pending: RefObject<boolean>
    localHeight: RefObject<number>
  },
  setInset: (inset: number) => void,
  metrics: WindowMetrics<Host>
) {
  const request = ++revision.current
  const node = host.current
  if (!node) return
  pending.current = true
  const measureWindow = (origin?: Origin) => {
    if (request !== revision.current || node !== host.current) return
    node.measureInWindow((x, y, width, height) => {
      if (request !== revision.current) return
      pending.current = false
      if (node !== host.current) return
      // Fabric subtracts the top system bar outside edge-to-edge mode.
      const screenX = x + (origin?.x ?? 0)
      const windowY =
        metrics.android &&
        metrics.edgeToEdge() === false &&
        y + height + (origin?.y ?? 0) + (metrics.statusBarHeight() ?? 0) <=
          metrics.screenHeight()
          ? y + (metrics.statusBarHeight() ?? 0)
          : y
      const screenBottom = windowY + (origin?.y ?? 0) + height
      const crossesKeyboard =
        keyboard &&
        (!('windowID' in keyboard) || keyboard.windowID === origin?.windowID) &&
        width > 0 &&
        keyboard.width > 0 &&
        keyboard.height > 0 &&
        screenX < keyboard.screenX + keyboard.width &&
        screenX + width > keyboard.screenX &&
        (screenBottom <= keyboard.screenY + keyboard.height ||
          keyboard.screenY + keyboard.height >= metrics.screenHeight())
      // Safe-area coordinates stay window relative. Only the keyboard
      // intersects the view in screen coordinates.
      const covered = Math.max(
        y + height - safeEdge,
        crossesKeyboard ? screenBottom - keyboard.screenY : 0
      )
      const scale =
        localHeight.current > 0 && height > 0 ? localHeight.current / height : 1
      setInset(Math.max(0, Math.min(height, covered)) * scale)
    })
  }
  const bridge = metrics.readBridge()
  const tag = keyboard && bridge?.keyboardWindow ? metrics.tag(node) : null
  if (tag == null || !bridge?.keyboardWindow) measureWindow()
  else bridge.keyboardWindow(tag).then(measureWindow, () => measureWindow())
}
