import '@testing-library/jest-dom'

import { defaultConfig as v5Config } from 'thestralui/presets/v5'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { Button } from 'thestralui'
import { describe, expect, it } from 'vitest'
import { tokenValue } from './renderedToken'

const conf = createThestralUI(v5Config)

const renderButton = (size?: any) =>
  render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      <Button size={size}>Save</Button>
    </ThestralUIProvider>
  ).getByRole('button')

// v5's numeric scales pin the frozen geometry: same heights as v6, with v5's
// own text and spacing (14px type on a 21px line, 7px vertical padding).
describe('button sizes under the v5 config', () => {
  it('renders md with v5 keys and pinned geometry', () => {
    const frame = renderButton('md')
    const frameStyle = getComputedStyle(frame)
    const textStyle = getComputedStyle(frame.querySelector('span')!)

    expect(frameStyle.minHeight).toBe('38px')
    expect(tokenValue(frameStyle.paddingBlock, conf.tokensParsed.space)).toBe(7)
    const font = conf.fontsParsed[conf.defaultFontToken]
    expect(tokenValue(textStyle.fontSize, font.size)).toBe(14)
    expect(tokenValue(textStyle.lineHeight, font.lineHeight)).toBe(21)
  })
})
