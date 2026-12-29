import type { CancellationSignal } from '../cancellation'
export function idle(
  signal: CancellationSignal,
  options: { min?: number; max?: number }
): Promise<void>
