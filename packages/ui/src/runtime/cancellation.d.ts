export interface CancellationSignal {
  readonly aborted: boolean
  addEventListener(event: 'abort', onAbort: () => void): void
}

export class AbortError extends Error {}
export function createCancellation(): { signal: CancellationSignal; abort(): void }
