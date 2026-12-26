process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import type { ViewProps } from '@thestralui/core'
import { View, ThestralUIProvider, createThestralUI } from '@thestralui/core'

const conf = createThestralUI(getDefaultThestralUIConfig())

const TestViewRenders = ({
  renderCount,
  ...props
}: ViewProps & { renderCount: { current: number } }) => {
  return (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <View data-test-renders={renderCount} {...props} />
    </ThestralUIProvider>
  )
}

describe('View', () => {
  test('renders once on mount', async () => {
    const renderCount = { current: 0 }
    render(<TestViewRenders renderCount={renderCount} />)
    expect(renderCount.current).toBe(1)
  })

  // test(`doesn't re-render on media query change if CSS`, async () => {
  //   const renderCount = { current: 0 }

  //   render(
  //     <TestViewRenders
  //       renderCount={renderCount}
  //       backgroundColor="blue"
  //       backgroundColor="sm:red"
  //     />
  //   )

  //   expect(renderCount.current).toBe(1)

  //   // re-configuring re-runs the media queries...
  //   configureMedia(conf)

  //   expect(renderCount.current).toBe(1)
  // })

  // test(`does re-render on media query change if not CSS`, async () => {
  //   const renderCount = { current: 0 }

  //   render(
  //     <TestViewRenders
  //       renderCount={renderCount}
  //       backgroundColor="blue"
  //       gap="sm:2"
  //     />
  //   )

  //   expect(renderCount.current).toBe(1)

  //   // re-configuring re-runs the media queries...
  //   // configureMedia({
  //   //   ...conf,
  //   //   media: {
  //   //     def
  //   //   },
  //   // })
  //   // expect(renderCount.current).toBe(2)
  // })
})
