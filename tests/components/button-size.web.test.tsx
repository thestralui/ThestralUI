import '@testing-library/jest-dom'

import { defaultConfig } from 'thestralui/presets/v6'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { themed } from '@thestralui/ui/components/media/icon/themed-icon'
import { render } from '@testing-library/react'
import type { FC } from 'react'
import { Button } from 'thestralui'
import { describe, expect, test, vi } from 'vitest'
import { tokenValue } from './renderedToken'

const config = createThestralUI(defaultConfig)

const CaptureIcon = themed(((props: any) => (
  <output data-testid="icon" data-size={props.size} />
)) as FC<any>)

function renderButton(size?: any) {
  const rendered = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button size={size} icon={CaptureIcon}>
        Save
      </Button>
    </ThestralUIProvider>
  )
  const button = rendered.getByRole('button')
  const frame = getComputedStyle(button)
  // jsdom's cascade loses the min-height class behind the base view reset, so
  // read the rule the class points at
  const minHeightClass = [...button.classList].find((name) => name.startsWith('_mh-'))
  const minHeight = minHeightClass
    ? [...document.styleSheets]
        .flatMap((sheet) => [...sheet.cssRules])
        .find((rule) => rule.cssText.startsWith(`.${minHeightClass} `))
        ?.cssText.match(/min-height: ([^;]+);/)?.[1]
    : undefined
  const text = getComputedStyle(rendered.getByText('Save'))
  const result = {
    height: frame.height,
    minHeight: minHeight && tokenValue(minHeight, config.tokensParsed.size),
    paddingVertical: tokenValue(frame.paddingBlock, config.tokensParsed.space),
    paddingHorizontal: tokenValue(frame.paddingInline, config.tokensParsed.space),
    fontSize: tokenValue(text.fontSize, config.fontsParsed.body.size),
    lineHeight: tokenValue(text.lineHeight, config.fontsParsed.body.lineHeight),
    icon: Number(rendered.getByTestId('icon').dataset.size),
  }
  rendered.unmount()
  return result
}

describe('button sizes on web', () => {
  test('can switch between an explicit and an inherited size', () => {
    const errors = vi.spyOn(console, 'error')
    const button = (size?: 'lg') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Button size={size} icon={CaptureIcon}>
          Save
        </Button>
      </ThestralUIProvider>
    )
    try {
      const view = render(button('lg'))
      expect(view.getByTestId('icon').dataset.size).toBe('16')
      view.rerender(button())
      expect(view.container.querySelector('button')?.textContent).toBe('Save')
      expect(
        errors.mock.calls.some(([message]) => String(message).includes('order of Hooks'))
      ).toBe(false)
    } finally {
      errors.mockRestore()
    }
  })

  test('sm, md and lg render the v6 table', () => {
    expect(renderButton('sm')).toEqual({
      height: '',
      minHeight: 34,
      paddingVertical: 6,
      paddingHorizontal: 12,
      fontSize: 14,
      lineHeight: 20,
      icon: 16,
    })
    expect(renderButton('md')).toEqual({
      height: '',
      minHeight: 38,
      paddingVertical: 8,
      paddingHorizontal: 16,
      fontSize: 14,
      lineHeight: 20,
      icon: 16,
    })
    expect(renderButton('lg')).toEqual({
      height: '',
      minHeight: 42,
      paddingVertical: 8,
      paddingHorizontal: 24,
      fontSize: 16,
      lineHeight: 24,
      icon: 16,
    })
  })

  test('the default is md', () => {
    expect(renderButton()).toEqual(renderButton('md'))
  })
})
