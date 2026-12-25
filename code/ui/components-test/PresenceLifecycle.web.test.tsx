import { act, cleanup, render } from '@testing-library/react'
import {
  AnimatePresence,
  ResetPresence,
  useIsPresent,
} from '@thestralui/animate-presence'
import { createAnimations } from '@thestralui/animations-css'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View, styled } from '@thestralui/core'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('a disabled reset preserves the parent exit for nested children', () => {
  function Marker() {
    return <output>{String(useIsPresent())}</output>
  }
  const view = render(
    <AnimatePresence present={false}>
      <ResetPresence disabled>
        <Marker />
      </ResetPresence>
    </AnimatePresence>
  )
  expect(view.container.textContent).toBe('false')
})

test('initial false suppresses authored enter styles and custom only supplies absent variants', () => {
  const driver = createAnimations({ quick: 'opacity 100ms linear' })
  const hook = vi.spyOn(driver, 'useAnimations')
  const config = createThestralUI({ ...getDefaultThestralUIConfig(), animations: driver })
  const Panel = styled(View, {
    variants: {
      side: { left: { marginLeft: 5 }, right: { marginRight: 5 } },
      badge: { true: { borderWidth: 1 } },
    } as const,
  })
  render(
    <ThestralUIProvider config={config}>
      <AnimatePresence initial={false} custom={{ side: 'right', width: 99, badge: true }}>
        <Panel transition="quick" side="left" width={20} opacity="1 enter:0" />
      </AnimatePresence>
    </ThestralUIProvider>
  )
  expect(hook.mock.calls.length).toBeGreaterThan(0)
  expect(hook.mock.calls[0][0].componentState.unmounted).toBe(false)
  expect(hook.mock.calls.at(-1)![0].props).toMatchObject({
    width: 20,
    side: 'left',
    badge: true,
  })
})

test('CSS exit waits for its transition and ignores an independent endless animation', async () => {
  vi.useFakeTimers()
  const config = createThestralUI({
    ...getDefaultThestralUIConfig(),
    animations: createAnimations({ quick: 'opacity 100ms linear' }),
  })
  const complete = vi.fn()
  const scene = (show: boolean) => (
    <ThestralUIProvider config={config}>
      <AnimatePresence onExitComplete={complete}>
        {show && <View transition="quick" data-testid="panel" opacity="1 exit:0" />}
      </AnimatePresence>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const exit = Promise.withResolvers<void>()
  page.getByTestId('panel').getAnimations = () =>
    [
      { finished: new Promise(() => {}), playState: 'running' },
      { transitionProperty: 'opacity', finished: exit.promise },
    ] as unknown as Animation[]
  page.rerender(scene(false))
  await act(async () => vi.advanceTimersByTime(50))
  expect(complete).not.toHaveBeenCalled()
  await act(async () => exit.resolve())
  expect(complete).toHaveBeenCalledOnce()
  expect(page.queryByTestId('panel')).toBeNull()
})

test('a mounted frame can opt out before its parent exits', () => {
  const config = createThestralUI({
    ...getDefaultThestralUIConfig(),
    animations: createAnimations({ quick: 'opacity 100ms linear' }),
  })
  const scene = (show: boolean, enabled: boolean) => (
    <ThestralUIProvider config={config}>
      <AnimatePresence>
        {show && (
          <View transition="quick" data-testid="frame" animatePresence={enabled} />
        )}
      </AnimatePresence>
    </ThestralUIProvider>
  )
  const page = render(scene(true, true))
  page.rerender(scene(true, false))
  page.rerender(scene(false, false))
  expect(page.queryByTestId('frame')).toBeNull()
})
