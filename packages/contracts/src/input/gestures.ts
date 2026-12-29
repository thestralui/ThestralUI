// Sheet, slider, toast, map, page indicator and card use web, PanResponder or gesture-handler input.
export interface Contact {
  identifier: number
  pageX: number
  pageY: number
}

export interface GestureSample {
  dx: number
  dy: number
  vx: number
  vy: number
  scale: number
  touches: readonly Contact[]
  changedTouches: readonly Contact[]
}

export interface GestureHandlers {
  shouldStart(sample: GestureSample): boolean
  onStart(sample: GestureSample): void
  onMove(sample: GestureSample): void
  onEnd(sample: GestureSample, cancelled: boolean): void
}

export interface Gestures<Host = unknown> {
  useGesture(handlers: GestureHandlers): Record<string, unknown>
  transfer?(
    host: Host,
    options: {
      value?: string
      onDrop?(value: string): void
      onDragChange?(dragging: boolean): void
    }
  ): () => void
}
