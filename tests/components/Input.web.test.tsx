import '@testing-library/jest-dom'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { View, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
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

it('keeps the requested web spelling and capitalization settings', () => {
  const view = render(<InputTest spellCheck={false} autoCapitalize="words" />)
  const input = view.getByRole('textbox')
  expect(input).toHaveAttribute('spellcheck', 'false')
  expect(input).toHaveAttribute('autocapitalize', 'words')
  view.rerender(<InputTest spellCheck autoCapitalize="characters" />)
  expect(input).toHaveAttribute('spellcheck', 'true')
  expect(input).toHaveAttribute('autocapitalize', 'characters')
})

it('forwards textarea scroll and consumes a submitted Enter without inserting a newline', () => {
  const submit = vi.fn()
  const scroll = vi.fn()
  const view = render(
    <ThestralUIProvider config={conf}>
      <TextArea defaultValue="one" onSubmitEditing={submit} onScroll={scroll} />
    </ThestralUIProvider>
  )
  const area = view.getByRole('textbox')
  fireEvent.scroll(area)
  expect(scroll).toHaveBeenCalledOnce()
  expect(fireEvent.keyDown(area, { key: 'Enter' })).toBe(false)
  expect(submit).toHaveBeenCalledWith({ nativeEvent: { text: 'one' } })
})

it('reports caret-only movement once and restores a controlled range across value updates', () => {
  const changed = vi.fn()
  const view = render(
    <InputTest
      value="sample"
      readOnly
      selection={{ start: 1, end: 3 }}
      onSelectionChange={changed}
    />
  )
  const input = view.getByRole('textbox') as HTMLInputElement
  input.setSelectionRange(4, 4)
  fireEvent(input, new Event('selectionchange'))
  expect(changed).toHaveBeenCalledWith({
    nativeEvent: { selection: { start: 4, end: 4 } },
  })
  fireEvent(input, new Event('select'))
  expect(changed).toHaveBeenCalledOnce()
  view.rerender(
    <InputTest value="longer text" readOnly selection={{ start: 1, end: 3 }} />
  )
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3])
})

it('omits unnamed controls from FormData and keeps explicit names', () => {
  const page = render(
    <ThestralUIProvider config={conf}>
      <form>
        <Input type="password" defaultValue="private" />
        <TextArea defaultValue="draft" />
        <Input name="username" defaultValue="test" />
      </form>
    </ThestralUIProvider>
  )
  const form = page.container.querySelector('form')!
  expect([...new FormData(form).entries()]).toEqual([['username', 'test']])
})

it('delivers printable browser keypress events with the input as their target', () => {
  const key = vi.fn()
  const page = render(
    <InputTest
      onKeyPress={(event) => {
        if (!('currentTarget' in event)) throw new Error('Expected a DOM keyboard event')
        key(event.key, event.currentTarget)
      }}
    />
  )
  const input = page.getByRole('textbox')
  fireEvent.keyPress(input, { key: 'z', charCode: 122 })
  expect(key).toHaveBeenCalledWith('z', input)
})
