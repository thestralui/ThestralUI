import type { Frames } from '../../../../contracts/src/environment/frames'

type Visibility = {
  currentState: string | null | undefined
  addEventListener(
    event: 'change',
    listener: (state: string) => void
  ): {
    remove(): void
  }
}
export function createFrameClock(
  requestFrame: Frames['requestFrame'],
  cancelFrame: Frames['cancelFrame'],
  appState: () => Visibility
): Frames
