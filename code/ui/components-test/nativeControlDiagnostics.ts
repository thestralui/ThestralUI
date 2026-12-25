import { expect, onTestFinished } from 'vitest'

export const nativeFailureSignal =
  '[ThestralUI] Native control failed. See onNativeControlFailure.'

// Subscribe after the fixture resets modules and installs its device registry.
export async function collectNativeFailures() {
  const { onNativeControlFailure } = await import('@thestralui/constants')
  const messages: string[] = []
  const stop = onNativeControlFailure(({ message }) => {
    messages.push(message)
  })
  onTestFinished(stop)
  return messages
}

export function expectRedactedRenderFailure(calls: unknown[][]) {
  const rendererNotice =
    'react-test-renderer is deprecated. See https://react.dev/warnings/react-test-renderer'
  expect(calls.filter(([message]) => message !== rendererNotice)).toEqual([
    [nativeFailureSignal],
  ])
}
