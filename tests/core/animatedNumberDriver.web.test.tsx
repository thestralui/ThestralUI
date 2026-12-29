process.env.THESTRALUI_TARGET = 'web'

import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { createAnimations } from '../animations-css/src'
import { getDefaultThestralUIConfig } from '../config-default'
import { ThestralUIProvider, createThestralUI, useAnimatedNumber } from '../web/src'

const config = createThestralUI({
  ...getDefaultThestralUIConfig(),
  animations: createAnimations({ quick: 'ease-out 100ms' }),
})

function AnimatedNumberConsumer() {
  useAnimatedNumber(0)
  return null
}

test('core CSS driver rejects animated-number hooks with the extras migration', () => {
  expect(() =>
    render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <AnimatedNumberConsumer />
      </ThestralUIProvider>
    )
  ).toThrow(/@thestralui\/animations-css\/extras/)
})
