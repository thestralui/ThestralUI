export interface CancellationSignal {
  readonly aborted: boolean
  addEventListener(event: 'abort', onAbort: () => void): void
}

export interface AbortError extends Error {}

export let createCancellation: () => { signal: CancellationSignal; abort(): void }

export let AbortError: new (message?: string) => AbortError

export function bindRuntimeCancellation(host: {
  createCancellation: typeof createCancellation
  AbortError: typeof AbortError
}) {
  ;({ createCancellation, AbortError } = host)
}
