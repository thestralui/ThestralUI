import '@testing-library/jest-dom'
import 'vitest-axe/extend-expect'

import { Button } from 'thestralui'
import { ButtonFrame } from '@thestralui/ui/components/actions/button/index'
import { SelectTriggerFrame } from '@thestralui/ui/components/forms/select/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { View, ThestralUIProvider, createThestralUI, styled } from 'thestralui/styling'
import type { RenderResult } from '@testing-library/react'
import { render } from '@testing-library/react'
import { createRef } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

const PlainButton = styled(Button, {
  variants: {
    plain: {
      true: {
        borderRadius: 3,
        gap: 2,
        height: 33,
        padding: 0,
      },
    },
  } as const,
})

function ButtonTest(props: React.ComponentProps<typeof Button>) {
  return (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <View>
        <Button {...props} />
      </View>
    </ThestralUIProvider>
  )
}

const BUTTON_ROLE = 'button'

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

describe('Button root text styling', () => {
  let rendered: RenderResult
  let buttonText: HTMLElement

  beforeEach(() => {
    rendered = render(<ButtonTest fontFamily="heading">Test</ButtonTest>)
    rendered.getByRole(BUTTON_ROLE)
    buttonText = rendered.getByText('Test')
  })

  it('should display the button text with the correct font-family class', async () => {
    expect(buttonText).toHaveClass('font_heading')
  })
})

describe('Button basic functionality', () => {
  it('should render a button element', () => {
    const ref = createRef<React.ComponentRef<typeof Button>>()
    const { getByRole } = render(<ButtonTest ref={ref}>Click me</ButtonTest>)
    expect(getByRole(BUTTON_ROLE)).toBeTruthy()
    expect(ref.current).toBe(getByRole(BUTTON_ROLE))
  })

  it('should display button text', () => {
    const { getByText } = render(<ButtonTest>Click me</ButtonTest>)
    expect(getByText('Click me')).toBeTruthy()
  })

  it('keeps intrinsic button tags for animated drivers and names the mounted hosts', () => {
    for (const Frame of [ButtonFrame, SelectTriggerFrame]) {
      expect(Frame.staticConfig.defaultProps).toMatchObject({
        render: 'button',
        type: 'button',
      })
    }
    const page = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <ButtonFrame aria-label="Add" />
        <SelectTriggerFrame>Language</SelectTriggerFrame>
      </ThestralUIProvider>
    )
    expect(page.getByRole('button', { name: 'Add' })).toHaveAttribute('type', 'button')
    expect(page.getByRole('button', { name: 'Language' })).toHaveAttribute(
      'type',
      'button'
    )
  })

  it('keeps the default type on the built-in host and respects custom render targets', () => {
    const page = render(<ButtonTest>Open</ButtonTest>)
    const original = page.getByRole('button', { name: 'Open' })
    expect(original).toHaveAttribute('type', 'button')
    page.rerender(<ButtonTest disabled>Open</ButtonTest>)
    expect(page.getByRole('button', { name: 'Open' })).toBeDisabled()
    page.rerender(<ButtonTest render={<button type="submit" />}>Submit</ButtonTest>)
    expect(page.getByRole('button', { name: 'Submit' })).toHaveAttribute('type', 'submit')
    page.rerender(<ButtonTest render={<a href="/docs" />}>Docs</ButtonTest>)
    const link = page.getByRole('link', { name: 'Docs' })
    expect(link).toHaveAttribute('href', '/docs')
    expect(link).not.toHaveAttribute('type')
    page.rerender(
      <ButtonTest role="button" render={<a href="/docs" />}>
        Docs
      </ButtonTest>
    )
    expect(page.getByRole('button', { name: 'Docs' })).not.toHaveAttribute('type')
  })

  it('lets a replacement host own its type without dropping explicit frame props', () => {
    for (const Frame of [ButtonFrame, SelectTriggerFrame]) {
      const page = render(
        <ThestralUIProvider config={conf} defaultTheme="light">
          <Frame render={<a href="/next" />}>Next</Frame>
          <Frame render={<button type="submit" />}>Send</Frame>
          <Frame render="button">Plain</Frame>
        </ThestralUIProvider>
      )
      expect(page.getByText('Next')).not.toHaveAttribute('type')
      expect(page.getByText('Send')).toHaveAttribute('type', 'submit')
      expect(page.getByText('Plain')).not.toHaveAttribute('type')
      page.unmount()
    }
    const page = render(
      <ButtonTest render={<button type="button" />} type="reset">
        Clear
      </ButtonTest>
    )
    expect(page.getByRole('button', { name: 'Clear' })).toHaveAttribute('type', 'reset')
    page.rerender(
      <ButtonTest render={<button type="submit" />} type={undefined}>
        Save
      </ButtonTest>
    )
    expect(page.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit')
  })

  it('should be focusable', () => {
    const { getByRole } = render(<ButtonTest>Click me</ButtonTest>)
    const button = getByRole(BUTTON_ROLE)
    expect(button).toHaveAttribute('tabindex', '0')
  })

  // issue #3914
  it('should forward native button html props to the element', () => {
    const { getByRole } = render(
      <ButtonTest
        type="submit"
        form="myForm"
        formAction="/submit"
        formMethod="post"
        formTarget="_blank"
        formNoValidate
        name="submitBtn"
        value="submit"
      >
        Submit
      </ButtonTest>
    )
    const button = getByRole(BUTTON_ROLE)
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveAttribute('form', 'myForm')
    expect(button).toHaveAttribute('formaction', '/submit')
    expect(button).toHaveAttribute('formmethod', 'post')
    expect(button).toHaveAttribute('formtarget', '_blank')
    expect(button).toHaveAttribute('formnovalidate')
    expect(button).toHaveAttribute('name', 'submitBtn')
    expect(button).toHaveAttribute('value', 'submit')
  })
})

describe('Button sizing', () => {
  it('sizes sm off the default and defaults to md', () => {
    const { getByTestId } = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Button data-testid="from-prop" size="sm">
          Direct
        </Button>
        <Button data-testid="as-default" size="md">
          Explicit
        </Button>
        <Button data-testid="default">Default</Button>
      </ThestralUIProvider>
    )

    // jsdom has no layout, so compare a property every size path sets
    const padding = (id: string) => getComputedStyle(getByTestId(id)).paddingInline
    expect(padding('as-default')).toBe(padding('default'))
    expect(padding('from-prop')).not.toBe(padding('default'))
  })

  it('lets circular resolver geometry override the size dynamic', () => {
    const { getByTestId } = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Button data-testid="circular" size="sm" circular>
          C
        </Button>
      </ThestralUIProvider>
    )

    const style = getComputedStyle(getByTestId('circular'))
    expect(style.width).not.toBe('')
    expect(style.width).toBe(style.height)
    expect(style.borderRadius).toBe('1000px')
  })

  it('lets child variants override size dynamic geometry', () => {
    const { getByTestId } = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <PlainButton data-testid="plain" size="sm" plain>
          Plain
        </PlainButton>
      </ThestralUIProvider>
    )

    const style = getComputedStyle(getByTestId('plain'))
    expect(style.padding).toBe('0px')
    expect(style.height).toBe('33px')
    expect(style.borderRadius).toBe('3px')
    expect(style.gap).toBe('2px')
  })
})
