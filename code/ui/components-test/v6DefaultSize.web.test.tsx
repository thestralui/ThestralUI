import '@testing-library/jest-dom'

import { defaultConfig as v6 } from '@thestralui/config/v6'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { render } from '@testing-library/react'
import { Button, Input } from 'thestralui'
import { describe, expect, test } from 'vitest'
import { tokenValue } from './renderedToken'

const config = createThestralUI(v6)

function DefaultControls() {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button>Save</Button>
      <Input aria-label="Name" />
    </ThestralUIProvider>
  )
}

describe('v6 default component size on web', () => {
  test('keeps Tailwind numeric tokens', () => {
    expect({
      size4: config.tokensParsed.size['4'].val,
      space4: config.tokensParsed.space['4'].val,
    }).toEqual({
      size4: 16,
      space4: 16,
    })
  })

  test('renders usable Button and Input geometry around the default type', () => {
    const rendered = render(<DefaultControls />)
    const button = rendered.getByRole('button')
    const buttonText = rendered.getByText('Save')
    const input = rendered.getByRole('textbox')
    const buttonStyle = getComputedStyle(button)
    const buttonTextStyle = getComputedStyle(buttonText)
    const inputStyle = getComputedStyle(input)

    // the default named size (md) never sets a height: line-height plus padding
    expect({
      buttonHeight: buttonStyle.height,
      buttonPadding: tokenValue(buttonStyle.paddingInline, config.tokensParsed.space),
      buttonPaddingBlock: tokenValue(buttonStyle.paddingBlock, config.tokensParsed.space),
      buttonRadius: tokenValue(buttonStyle.borderRadius, config.tokensParsed.radius),
      buttonFontSize: tokenValue(buttonTextStyle.fontSize, config.fontsParsed.body.size),
      buttonLineHeight: tokenValue(
        buttonTextStyle.lineHeight,
        config.fontsParsed.body.lineHeight
      ),
      inputHeight: inputStyle.height,
      inputPadding: tokenValue(inputStyle.paddingInline, config.tokensParsed.space),
      inputPaddingBlock: tokenValue(inputStyle.paddingBlock, config.tokensParsed.space),
      inputRadius: tokenValue(inputStyle.borderRadius, config.tokensParsed.radius),
      inputFontSize: tokenValue(inputStyle.fontSize, config.fontsParsed.body.size),
      inputLineHeight: tokenValue(
        inputStyle.lineHeight,
        config.fontsParsed.body.lineHeight
      ),
    }).toEqual({
      buttonHeight: '',
      buttonPadding: 16,
      buttonPaddingBlock: 8,
      buttonRadius: 6,
      buttonFontSize: 14,
      buttonLineHeight: 20,
      inputHeight: '',
      inputPadding: 16,
      inputPaddingBlock: 8,
      inputRadius: 6,
      inputFontSize: 14,
      inputLineHeight: 20,
    })
  })
})
