import '@testing-library/jest-dom'
import { Input, TextArea } from '@thestralui/input'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { View, ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

function InputTest(props: React.ComponentProps<typeof Input>) {
  return (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <View>
        <Input {...props} />
      </View>
    </ThestralUIProvider>
  )
}

describe('Input web type prop', () => {
  it('should render with type="number"', () => {
    const { container } = render(<InputTest type="number" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'number')
  })

  it('should render with type="email"', () => {
    const { container } = render(<InputTest type="email" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'email')
  })

  it('should render with type="tel"', () => {
    const { container } = render(<InputTest type="tel" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'tel')
  })

  it('should render with type="password"', () => {
    const { container } = render(<InputTest type="password" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'password')
  })

  it('should render with type="url"', () => {
    const { container } = render(<InputTest type="url" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'url')
  })

  it('should render with type="search"', () => {
    const { container } = render(<InputTest type="search" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('type', 'search')
  })
})

describe('Input web inputMode prop', () => {
  it('should render with inputMode="numeric"', () => {
    const { container } = render(<InputTest inputMode="numeric" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('inputmode', 'numeric')
  })

  it('should render with inputMode="decimal"', () => {
    const { container } = render(<InputTest inputMode="decimal" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('inputmode', 'decimal')
  })

  it('should render with inputMode="email"', () => {
    const { container } = render(<InputTest inputMode="email" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('inputmode', 'email')
  })

  it('should render with inputMode="tel"', () => {
    const { container } = render(<InputTest inputMode="tel" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('inputmode', 'tel')
  })
})

describe('Input web default behavior', () => {
  it('should render an input element', () => {
    const { container } = render(<InputTest />)
    const input = container.querySelector('input')
    expect(input).toBeTruthy()
  })

  it('should support placeholder', () => {
    const { container } = render(<InputTest placeholder="Enter text" />)
    const input = container.querySelector('input')
    expect(input).toHaveAttribute('placeholder', 'Enter text')
  })

  it('should support disabled', () => {
    const { container } = render(<InputTest disabled />)
    const input = container.querySelector('input')
    expect(input).toBeDisabled()
  })
})

describe('Input autoFocus', () => {
  it('should focus the input element on mount when autoFocus is set', () => {
    const { container } = render(<InputTest autoFocus />)
    const input = container.querySelector('input')
    expect(input).toHaveFocus()
  })
})

it('lets Enter confirm an IME candidate before submitting the completed text', () => {
  const submit = vi.fn()
  const keyDown = vi.fn()
  const page = render(
    <InputTest defaultValue="東京" onKeyDown={keyDown} onSubmitEditing={submit} />
  )
  const input = page.getByRole('textbox')
  expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(true)
  expect(fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })).toBe(true)
  expect(submit).not.toHaveBeenCalled()
  expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false)
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit).toHaveBeenCalledWith({ nativeEvent: { text: '東京' } })
  expect(keyDown).toHaveBeenCalledTimes(3)
})

describe('secure web fields', () => {
  it('renders a password input for TextArea and multiline Input without exposing a textarea', () => {
    const { container } = render(
      <ThestralUIProvider config={conf}>
        <TextArea type="password" defaultValue="first" />
        <Input multiline type="password" defaultValue="second" />
        <Input rows={4} secureTextEntry defaultValue="third" />
      </ThestralUIProvider>
    )
    expect(container.querySelector('textarea')).toBeNull()
    const passwords = container.querySelectorAll<HTMLInputElement>(
      'input[type="password"]'
    )
    expect(Array.from(passwords, (node) => node.value)).toEqual([
      'first',
      'second',
      'third',
    ])
    for (const node of passwords) expect(node.hasAttribute('rows')).toBe(false)
  })

  it('masks the legacy secureTextEntry flag and keeps explicitly hidden fields invisible', () => {
    const { container, rerender } = render(
      <InputTest secureTextEntry defaultValue="private" />
    )
    expect(container.querySelector('input')).toHaveAttribute('type', 'password')
    rerender(<InputTest type="hidden" secureTextEntry multiline defaultValue="private" />)
    expect(container.querySelector('input')).toHaveAttribute('type', 'hidden')
    expect(container.querySelector('textarea')).toBeNull()
  })

  it('restores an ordinary textarea when password mode ends', () => {
    const { container, rerender } = render(<InputTest multiline secureTextEntry />)
    expect(container.querySelector('input')).toHaveAttribute('type', 'password')
    rerender(<InputTest multiline secureTextEntry={false} />)
    expect(container.querySelector('textarea')).toBeTruthy()
  })
})

it.each(['onKeyDown', 'onKeyDownCapture'] as const)(
  'respects Enter cancellation in %s before calling onSubmitEditing',
  (handler) => {
    const submit = vi.fn()
    const cancel = vi.fn((event: React.KeyboardEvent) => event.preventDefault())
    const props = { [handler]: cancel }
    const { container } = render(<InputTest {...props} onSubmitEditing={submit} />)
    expect(fireEvent.keyDown(container.querySelector('input')!, { key: 'Enter' })).toBe(
      false
    )
    expect(cancel).toHaveBeenCalledOnce()
    expect(submit).not.toHaveBeenCalled()
  }
)

it.each(['number', 'email', 'date'])(
  'skips unsupported selection on %s and reapplies the range when changing to text',
  (type) => {
    const selection = { start: 1, end: 3 }
    const value =
      type === 'date' ? '2026-12-10' : type === 'email' ? 'test@example.com' : '1234'
    const { container, rerender } = render(
      <InputTest type={type} defaultValue={value} selection={selection} />
    )
    expect(container.querySelector('input')?.selectionStart).toBeNull()
    rerender(<InputTest type="text" defaultValue={value} selection={selection} />)
    const input = container.querySelector('input')!
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3])
  }
)
