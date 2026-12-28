type RetryPublishOptions = {
  publish: () => Promise<void>
  isPublished: () => Promise<boolean>
  sleep: (ms: number) => Promise<unknown>
  attempts?: number
  delayMs?: number
  onRetry?: (attempt: number, delayMs: number) => void
}

export function isTransientRegistryError(error: unknown) {
  return /\b(?:E(?:429|5\d\d)|ECONNRESET|ETIMEDOUT|EAI_AGAIN|(?:HTTP|status(?: code)?|returned|GET|PUT|POST|npm error)\s+(?:429|5\d\d))\b/i.test(
    String(error)
  )
}

export async function retryTransientPublish({
  publish,
  isPublished,
  sleep,
  attempts = 5,
  delayMs = 15_000,
  onRetry,
}: RetryPublishOptions) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await publish()
      return
    } catch (error) {
      // npm can fail locally after the registry accepted the upload. Never
      // retry an immutable version that is already visible.
      if (await isPublished()) return

      if (!isTransientRegistryError(error) || attempt === attempts) {
        throw error
      }

      const wait = attempt * delayMs
      onRetry?.(attempt, wait)
      await sleep(wait)
    }
  }
}
