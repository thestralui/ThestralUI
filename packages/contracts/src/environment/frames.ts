// Motion, hooks and performance measurements use the browser or native frame clock.
export interface Frames {
  requestFrame(callback: (timestamp: number) => void): number
  cancelFrame(handle: number): void
  isVisible(): boolean
  subscribeVisibility(listener: (visible: boolean) => void): () => void
}
