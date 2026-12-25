import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createAnimations } from '@thestralui/animations-css'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { render } from '@testing-library/react'
import { useRef, useState } from 'react'
import { expect, test } from 'vitest'

test('a static frame can gain a transition and switch between drivers with different hooks', () => {
  const primary = createAnimations({ fade: 'opacity 230ms linear' })
  const secondary = {
    ...primary,
    useAnimations() {
      const [opacity] = useState(0.4)
      useRef(null)
      return { style: { opacity } }
    },
  }
  const config = createThestralUI({
    ...getDefaultThestralUIConfig('web'),
    animations: { default: primary, secondary } as never,
  })
  const show = (animatedBy?: string, transition = true) => (
    <ThestralUIProvider config={config}>
      <View
        data-testid="frame"
        {...(animatedBy ? { animatedBy } : {})}
        {...(animatedBy && transition ? { transition: 'fade' } : {})}
      />
    </ThestralUIProvider>
  )
  const view = render(show())
  try {
    view.rerender(show('default'))
    expect(view.getByTestId('frame').style.transition).toContain('230ms')
    view.rerender(show('secondary'))
    expect(view.getByTestId('frame').style.opacity).toBe('0.4')
    view.rerender(show('default'))
    expect(view.getByTestId('frame').style.transition).toContain('230ms')
    view.rerender(show('secondary', false))
    expect(view.getByTestId('frame').style.opacity).toBe('')
    view.rerender(show('secondary'))
    expect(view.getByTestId('frame').style.opacity).toBe('0.4')
  } finally {
    view.unmount()
  }
})
