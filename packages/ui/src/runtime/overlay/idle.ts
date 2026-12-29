import type { CancellationSignal } from '../cancellation'

export let idle: (
  signal: CancellationSignal,
  options: { min?: number; max?: number }
) => Promise<void>

export function bindRuntimeOverlayIdle(host: { idle: typeof idle }) {
  ;({ idle } = host)
}
