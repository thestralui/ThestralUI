/// <reference path="./fixtureTypes.d.ts" />
import '@testing-library/jest-dom'
import 'vitest-axe/extend-expect'

import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  View,
  ThestralUIProvider,
  createThestralUI,
  style,
  styled,
  withStaticProperties,
} from 'thestralui/styling'
import type { RenderResult } from '@testing-library/react'
import { fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vitest } from 'vitest'
import { axe } from 'vitest-axe'

const conf = createThestralUI(getDefaultThestralUIConfig())

const CheckboxFrame = styled(Checkbox, {
  displayName: 'CheckboxTestFrame',
  width: 20,
  height: 20,
  borderRadius: 4,
  borderWidth: 1,
})

const CheckboxIndicator = styled(Checkbox.Indicator, {
  displayName: 'CheckboxTestIndicator',
  width: 10,
  height: 10,
  backgroundColor: 'color',
})

const activeIndicatorStyle = style({ opacity: 0.5 })

const CheckboxSkin = withStaticProperties(CheckboxFrame, {
  Indicator: CheckboxIndicator,
})

function CheckboxTest(props: React.ComponentProps<typeof Checkbox>) {
  return (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <View>
        <CheckboxSkin {...props} aria-label="basic checkbox">
          <CheckboxSkin.Indicator
            activeStyle={activeIndicatorStyle}
            data-testid={INDICATOR_TEST_ID}
          />
        </CheckboxSkin>
      </View>
    </ThestralUIProvider>
  )
}

const CHECKBOX_ROLE = 'checkbox'
const INDICATOR_TEST_ID = 'checkbox-indicator'

it('retains checked state when switching between a button and a native input', () => {
  const view = render(<CheckboxTest />)
  fireEvent.click(view.getByRole(CHECKBOX_ROLE))
  view.rerender(<CheckboxTest native="web" />)
  expect(view.getByRole(CHECKBOX_ROLE)).toBeInstanceOf(HTMLInputElement)
  expect(view.getByRole(CHECKBOX_ROLE)).toBeChecked()
  view.rerender(<CheckboxTest />)
  expect(view.getByTestId(INDICATOR_TEST_ID)).toBeVisible()
})

it('passes accessible names and label targets to native HTML checkboxes', () => {
  const { getByRole } = render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      <Checkbox native="web" aria-label="Email" />
      <span id="sms-label">SMS</span>
      <Checkbox native="web" aria-labelledby="sms-label" />
      <label htmlFor="call">Call</label>
      <Checkbox native="web" id="call" />
    </ThestralUIProvider>
  )
  for (const name of ['Email', 'SMS', 'Call']) {
    expect(getByRole('checkbox', { name }).tagName).toBe('INPUT')
  }
})

global.ResizeObserver = class ResizeObserver {
  cb: any
  constructor(cb: any) {
    this.cb = cb
  }
  observe() {
    this.cb([{ borderBoxSize: { inlineSize: 0, blockSize: 0 } }])
  }
  unobserve() {}
  disconnect() {}
}

describe('given a default Checkbox', () => {
  let rendered: RenderResult
  let checkbox: HTMLElement
  let indicator: HTMLElement | null

  beforeEach(() => {
    rendered = render(<CheckboxTest />)
    checkbox = rendered.getByRole(CHECKBOX_ROLE)
    indicator = rendered.queryByTestId(INDICATOR_TEST_ID)
  })

  it('applies dimensions from the copied skin', async () => {
    expect(checkbox).toHaveStyle({
      width: '20px',
      height: '20px',
    })
  })

  it('should have no accessibility violations', async () => {
    expect(await axe(rendered.container)).toHaveNoViolations()
  })

  describe('when clicking the checkbox', () => {
    beforeEach(async () => {
      fireEvent.click(checkbox)
      indicator = rendered.queryByTestId(INDICATOR_TEST_ID)
    })

    it('should render a visible indicator', () => {
      expect(indicator).toBeVisible()
      expect(indicator).toHaveStyle({ opacity: '0.5' })
    })

    describe('and clicking the checkbox again', () => {
      beforeEach(async () => {
        fireEvent.click(checkbox)
      })

      it('should remove the indicator', () => {
        expect(indicator).not.toBeInTheDocument()
      })
    })
  })
})

describe('given a disabled Checkbox', () => {
  let rendered: RenderResult

  beforeEach(() => {
    rendered = render(<CheckboxTest disabled />)
  })

  it('should have no accessibility violations', async () => {
    expect(await axe(rendered.container)).toHaveNoViolations()
  })
})

describe('given a Checkbox with an onPress handler', () => {
  it('calls the handler and still updates checked state', () => {
    const onPress = vitest.fn()
    const rendered = render(<CheckboxTest onPress={onPress} />)

    fireEvent.click(rendered.getByRole(CHECKBOX_ROLE))

    expect(onPress).toHaveBeenCalledOnce()
    expect(rendered.getByTestId(INDICATOR_TEST_ID)).toBeVisible()
  })
})

describe('given an uncontrolled `checked` Checkbox', () => {
  let rendered: RenderResult
  let checkbox: HTMLElement
  let indicator: HTMLElement | null
  const onCheckedChange = vitest.fn()

  beforeEach(() => {
    rendered = render(<CheckboxTest defaultChecked onCheckedChange={onCheckedChange} />)
    checkbox = rendered.getByRole(CHECKBOX_ROLE)
    indicator = rendered.queryByTestId(INDICATOR_TEST_ID)
  })

  it('should have no accessibility violations', async () => {
    expect(await axe(rendered.container)).toHaveNoViolations()
  })

  describe('when clicking the checkbox', () => {
    beforeEach(async () => {
      fireEvent.click(checkbox)
    })

    it('should remove the indicator', () => {
      expect(indicator).not.toBeInTheDocument()
    })

    it('should call `onCheckedChange` prop', () => {
      expect(onCheckedChange).toHaveBeenCalled()
    })
  })
})

describe('given a controlled `checked` Checkbox', () => {
  let rendered: RenderResult
  let checkbox: HTMLElement
  const onCheckedChange = vitest.fn()

  beforeEach(() => {
    rendered = render(<CheckboxTest checked onCheckedChange={onCheckedChange} />)
    checkbox = rendered.getByRole(CHECKBOX_ROLE)
  })

  describe('when clicking the checkbox', () => {
    beforeEach(() => {
      fireEvent.click(checkbox)
    })

    it('should call `onCheckedChange` prop', () => {
      expect(onCheckedChange).toHaveBeenCalled()
    })
  })
})

it('preserves the system checkmark and places outer spacing on the web wrapper', () => {
  const page = render(
    <CheckboxTest native="web" marginLeft={40} alignSelf="flex-end" defaultChecked />
  )
  const input = page.getByRole('checkbox')
  const label = input.closest('label')!
  const stylesheet = document.createElement('style')
  // Make the reset explicit because jsdom can report the browser default for all: unset.
  stylesheet.textContent = `input[type="checkbox"] { appearance: none; }\n${conf.getCSS()}`
  document.head.appendChild(stylesheet)
  try {
    expect(getComputedStyle(label).marginLeft).toBe('40px')
    expect(getComputedStyle(label).alignSelf).toBe('flex-end')
    expect(getComputedStyle(input).appearance).toBe('auto')
    expect(getComputedStyle(input).marginLeft).not.toBe('40px')
  } finally {
    stylesheet.remove()
  }
})
