// Playwright and the fixture app are separate TypeScript projects. These
// browser records are populated by the named cases before the tests read them.
interface Window {
  __enterExitFrames: Record<string, number[]>
  __enterExitReady: Record<string, boolean>
  __commits: number
  __dialogPresenceEvents: Record<
    string,
    { open: boolean; elapsed: number; frames: number }[]
  >
  __selectRenders: { items: number; select: number }
}
declare var __accordionFirstFrames: {
  wrapperHeight: number
  contentBottom: number
  markerY: number
}[]
declare var __popoverHoverOpenTiming: { enteredAt: number; openedAt: number }
declare var __popoverHoverCloseTiming: {
  leftAt: number
  closedAt: number
  opacitySamples: number[]
}
