export class AbortError extends Error {
  constructor(message = '') {
    super(message)
    this.name = 'AbortError'
  }
}

export type CancellationSignal = AbortSignal

export function createCancellation(): AbortController {
  return new AbortController()
}
