import { act, cleanup, render } from '@testing-library/react'
import { AnimatePresence } from '@thestralui/animate-presence'
import { createAnimations } from '@thestralui/animations-css'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

async function exitWithAnimation(
  endTime: number,
  playState = 'running',
  playbackRate = 1
) {
  vi.useFakeTimers()
  const config = createThestralUI({
    ...getDefaultThestralUIConfig(),
    animations: createAnimations({ quick: 'opacity 100ms linear' }),
  })
  const complete = vi.fn()
  const scene = (show: boolean) => (
    <ThestralUIProvider config={config}>
      <AnimatePresence onExitComplete={complete}>
        {show && <View transition="quick" data-testid="panel" opacity="1 exit:1" />}
      </AnimatePresence>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const { promise, resolve } = Promise.withResolvers<void>()
  const animation = {
    finished: promise,
    resolve,
    effect: { getComputedTiming: () => ({ endTime }) },
    playState,
    playbackRate,
  }
  page.getByTestId('panel').getAnimations = () => [animation] as unknown as Animation[]
  page.rerender(scene(false))
  await act(async () => vi.advanceTimersByTime(40))
  return { complete, animation }
}

test('CSS exit waits for a short WAAPI animation to finish', async () => {
  const { complete, animation } = await exitWithAnimation(100)
  expect(complete).not.toHaveBeenCalled()
  await act(async () => animation.resolve())
  expect(complete).toHaveBeenCalledOnce()
})

test.each([
  ['long', 60000, 'running', 1],
  ['infinite', Infinity, 'running', 1],
  ['paused', 100, 'paused', 1],
  ['stalled', 100, 'running', 0],
  ['slow', 100, 'running', 0.01],
] as const)('CSS exit ignores a %s WAAPI animation', async (_, duration, state, rate) => {
  const { complete } = await exitWithAnimation(duration, state, rate)
  expect(complete).toHaveBeenCalledOnce()
})

test('a short WAAPI animation that stalls cannot outlive the exit duration', async () => {
  const { complete, animation } = await exitWithAnimation(80)
  expect(complete).not.toHaveBeenCalled()
  animation.playState = 'paused'
  await act(async () => vi.advanceTimersByTime(100))
  expect(complete).toHaveBeenCalledOnce()
  await act(async () => animation.resolve())
  expect(complete).toHaveBeenCalledOnce()
})
