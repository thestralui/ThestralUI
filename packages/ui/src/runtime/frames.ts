import { checkedRuntime } from './runtime'

// Publication is allowed before the application installs a frame clock.
export function requestFrame(run: () => void) {
  const schedule = checkedRuntime().requestFrame ?? setTimeout
  schedule(run)
}
