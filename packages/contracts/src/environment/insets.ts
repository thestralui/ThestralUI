// Styling, positioning, sheet, navigation and toast read one web, native or safe-area-context snapshot.
export interface SafeAreaInsets {
  top: number
  right: number
  bottom: number
  left: number
}

export interface SafeAreaFrame {
  x: number
  y: number
  width: number
  height: number
}

/** The native keyboard reports a frame relative to the screen, before conversion to window coordinates. */
export type KeyboardMetrics = Readonly<{
  screenX: number
  screenY: number
  width: number
  height: number
}>

export interface SafeAreaMetrics {
  insets: SafeAreaInsets
  frame: SafeAreaFrame
}

export interface InsetsSnapshot extends SafeAreaMetrics {
  /** Frame in window coordinates, absent when no software keyboard is visible. */
  keyboard: SafeAreaFrame | null
}

export interface Insets {
  useInsets(): InsetsSnapshot
}
