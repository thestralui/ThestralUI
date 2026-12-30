import * as motion from '@thestralui/motion'
import { render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import {
  createAnimations,
  setupMotion,
} from '../../packages/thestralui/src/setup/motion/motion/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'

setupMotion(motion)

const config = createThestralUI({
  ...getDefaultThestralUIConfig(),
  animations: createAnimations({ quick: { duration: 300, easing: 'linear' } }),
})

test('a Motion layout tween starts on the painted frame and hands off that position on reversal', () => {
  const panel = (minHeight: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View transition="quick" minHeight={minHeight} data-testid="panel" />
    </ThestralUIProvider>
  )
  const page = render(panel(100))
  const node = page.getByTestId('panel')
  const documentClock = { currentTime: 100 }
  const timeline = Object.getOwnPropertyDescriptor(document, 'timeline')
  Object.defineProperty(document, 'timeline', {
    configurable: true,
    value: documentClock,
  })
  const wall = vi.spyOn(performance, 'now').mockReturnValue(220)
  const active = {
    startTime: null,
    currentTime: 0,
    playState: 'running',
    cancel: vi.fn(),
  }
  const animate = vi.fn().mockReturnValueOnce(active).mockReturnValue({})
  node.animate = animate
  try {
    page.rerender(panel(0))
    expect(animate).toHaveBeenCalledOnce()
    expect.soft(active.startTime).toBe(documentClock.currentTime)

    // While JavaScript was busy the browser only painted half the transition.
    wall.mockReturnValue(570)
    documentClock.currentTime += 150
    active.currentTime = 150
    node.style.minHeight = '50px'
    page.rerender(panel(100))
    expect(active.cancel).toHaveBeenCalledOnce()
    expect(node.style.minHeight).toBe('50px')
  } finally {
    wall.mockRestore()
    if (timeline) Object.defineProperty(document, 'timeline', timeline)
    else Reflect.deleteProperty(document, 'timeline')
    page.unmount()
  }
})
