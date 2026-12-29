// @vitest-environment happy-dom
import { fireEvent, render, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('NODE_ENV', 'development')
  vi.stubEnv('THESTRALUI_TARGET', 'web')
})

import { createThestralUI, setupDev, ThestralUIProvider, View } from 'thestralui/styling'
import { TypographyProvider } from '@thestralui/ui/styling/typography/typography'

afterEach(() => vi.unstubAllEnvs())

test('the visible inspector caption follows its local role, scale and browser units', async () => {
  setupDev({ visualizer: { delay: 0 } })
  const config = createThestralUI({ tokens: {}, themes: { light: { color: '#111' } } })

  function fixture(scale: number) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="default" />
        <TypographyProvider
          bodyFamily="Georgia"
          roles={{ caption: { size: 10, leading: 1.6, weight: '600' } }}
        >
          <TypographyProvider scale={scale}>
            <View testID="custom" />
          </TypographyProvider>
        </TypographyProvider>
      </ThestralUIProvider>
    )
  }

  const rendered = render(fixture(2))
  const tooltip = (id: string) =>
    rendered.getByTestId(id).querySelector<HTMLElement>(':scope > span > span')
  try {
    fireEvent.keyDown(window, { key: 'Alt' })
    await waitFor(() => expect(tooltip('custom')).toBeTruthy())
    expect(tooltip('default')!.style.fontSize).toBe('0.75rem')
    expect(tooltip('custom')!.style.fontSize).toBe('1.25rem')
    expect(tooltip('custom')!.style.lineHeight).toBe('2rem')
    expect(tooltip('custom')!.style.fontFamily).toBe('Georgia')
    expect(tooltip('custom')!.style.fontWeight).toBe('600')

    rendered.rerender(fixture(1))
    await waitFor(() => expect(tooltip('custom')?.style.fontSize).toBe('0.625rem'))
    expect(tooltip('default')!.style.fontSize).toBe('0.75rem')
    fireEvent.keyUp(window, { key: 'Alt' })
    expect(tooltip('custom')).toBeNull()
  } finally {
    rendered.unmount()
  }
})
