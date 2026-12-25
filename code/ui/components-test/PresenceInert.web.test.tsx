import { render } from '@testing-library/react'
import { AnimatePresence } from '@thestralui/animate-presence'
import { createAnimations } from '@thestralui/animations-css'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { expect, test } from 'vitest'

test('an exiting region is inert until it re-enters', () => {
  const config = createThestralUI({
    ...getDefaultThestralUIConfig(),
    animations: {
      ...createAnimations({ slow: 'opacity 500ms linear' }),
      useAnimations: () => null,
    },
  })
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <AnimatePresence>
        {open && (
          <View transition="slow" testID="region" opacity="1 exit:0">
            <button type="button">Go</button>
          </View>
        )}
      </AnimatePresence>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const region = page.getByTestId('region')
  page.rerender(scene(false))
  expect(region.isConnected).toBe(true)
  expect(region.hasAttribute('inert')).toBe(true)
  page.rerender(scene(true))
  expect(region.hasAttribute('inert')).toBe(false)
})
