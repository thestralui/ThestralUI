process.env.THESTRALUI_TARGET = 'web'

import { render } from '@testing-library/react'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { View as TailwindView } from 'thestralui/tailwind'
import { describe, expect, test } from 'vitest'
import config from '@thestralui/test-config'
import { createMockAnimationDriver } from './mockAnimationDriver'

const renderedStyles: Record<string, unknown>[] = []

const animationDriver = createMockAnimationDriver({ inputStyle: 'value' })
const useAnimations = animationDriver.useAnimations
animationDriver.useAnimations = (props) => {
  renderedStyles.push(props.style as Record<string, unknown>)
  return useAnimations(props)
}

const conf = createThestralUI({
  ...config.getDefaultThestralUIConfig(),
  animations: animationDriver,
})

describe('Tailwind lifecycle clauses', () => {
  test('enter:opacity-0 supplies the first animated frame', () => {
    renderedStyles.length = 0

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <TailwindView transition="100ms" className="enter:opacity-0" />
      </ThestralUIProvider>
    )

    expect(renderedStyles[0]?.opacity).toBe(0)
  })
})
