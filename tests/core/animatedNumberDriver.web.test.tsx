process.env.THESTRALUI_TARGET = 'web'

import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { createAnimations } from '../../packages/thestralui/src/setup/motion/css/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  createThestralUI,
  useAnimatedNumber,
} from 'thestralui/styling'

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
  ).toThrow(/thestralui\/animations\/css/)
})
