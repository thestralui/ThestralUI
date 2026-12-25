import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { PopperContent, PopperProviderFast } from '@thestralui/popper'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('native positioning enables the animation driver when measurement succeeds at zero', async () => {
  const initial = getDefaultThestralUIConfig('native')
  const useAnimations = vi.fn(() => null)
  const config = createThestralUI({
    ...initial,
    animations: { ...initial.animations, isStub: false, useAnimations },
  })
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  let scene!: ReactTestRenderer
  try {
    await act(async () => {
      scene = create(
        <ThestralUIProvider config={config}>
          <PopperProviderFast open hasFloating refs={refs as never} x={0} y={100}>
            <PopperContent animatePosition transition="140ms" />
          </PopperProviderFast>
        </ThestralUIProvider>
      )
    })
    expect(useAnimations).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ animatePresence: false, transition: '140ms' }),
      })
    )
  } finally {
    await act(async () => scene?.unmount())
  }
})
