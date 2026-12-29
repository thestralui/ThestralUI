import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '../../../../contracts/src/environment/insets'

export function sheetWindow(
  { height, width, scale }: { height: number; width: number; scale: number },
  frame: SafeAreaFrame | null | undefined,
  insets: SafeAreaInsets | null | undefined,
  screenHeight: number,
  edgeToEdge: () => boolean | undefined
) {
  // Screens measures every stop against the dialog decor, which can occupy
  // only part of a display in split screen. Legacy windows exclude the bars.
  const bars = (insets?.top ?? 0) + (insets?.bottom ?? 0)
  let dialogHeight = height
  if (height < screenHeight && bars > 0) {
    if (!edgeToEdge()) {
      dialogHeight = Math.min(screenHeight, height + bars)
    } else if (
      frame &&
      frame.x === 0 &&
      frame.y === 0 &&
      Math.abs(frame.width - width) * scale <= 1 &&
      frame.height > height &&
      [insets?.top, insets?.bottom, bars].some(
        (inset) => inset && Math.abs(frame.height - height - inset) * scale <= 1
      )
    ) {
      // Before the Activity is attached, RN can report app bounds without
      // a system bar even for edge-to-edge windows. Only restore a measured
      // bar difference, never a stale full-screen frame during a resize.
      dialogHeight = frame.height
    }
  }
  return { bars, dialogHeight }
}
