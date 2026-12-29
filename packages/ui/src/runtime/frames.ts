import { currentRuntime } from './runtime'

// Before setup (including server rendering) there may be no host clock.
export function requestFrame(run: () => void) {
  const schedule = currentRuntime()?.requestFrame
  if (schedule) schedule(run)
  else setTimeout(run, 0)
}
