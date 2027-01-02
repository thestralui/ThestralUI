import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { MessageProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { wrap } from './controlFixture'

afterEach(cleanup)

import { SignaturePad, type Signature } from 'thestralui/signature-pad'
import {
  appendStroke,
  simplify,
} from '../../packages/ui/src/components/forms/signature-pad/signature-pad.model'

function draw(surface: HTMLElement, cancelled = false) {
  // jsdom has no layout. Give the pen a measured 2:1 signing area.
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 360, 180))
  const start = { button: 0, pointerId: 7, isPrimary: true, clientX: 36, clientY: 90 }
  fireEvent.pointerDown(surface, start)
  fireEvent.pointerMove(surface, { ...start, clientX: 180, clientY: 18 })
  if (cancelled) fireEvent.pointerCancel(surface, start)
  else fireEvent.pointerUp(surface, { ...start, clientX: 324, clientY: 90 })
}

test('accepts physical coordinates in RTL, ignores cancellation and undoes to null', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <MessageProvider messages={{ 'signature.count': 'عدد {count}' }}>
        <SignaturePad
          testID="sign"
          label="المستلم"
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          onValueChange={change}
        />
      </MessageProvider>
    )
  )
  const surface = view.getByTestId('sign-surface')
  draw(surface, true)
  expect(change).not.toHaveBeenCalled()
  draw(surface)
  expect(change).toHaveBeenCalledExactlyOnceWith({
    kind: 'ink',
    strokes: [
      [
        { x: 0.1, y: 0.5 },
        { x: 0.5, y: 0.1 },
        { x: 0.9, y: 0.5 },
      ],
    ],
  })
  expect(view.getByTestId('sign-count')).toHaveTextContent('عدد ١')
  const sample = { button: 0, isPrimary: true, pointerId: 4, clientX: 2, clientY: 5 }
  fireEvent.pointerDown(surface, sample)
  fireEvent.pointerUp(surface, sample)
  expect(surface.querySelectorAll('circle')).toHaveLength(1)
  fireEvent.click(view.getByTestId('sign-undo'))
  expect(surface.querySelectorAll('path')).toHaveLength(1)
  fireEvent.click(view.getByTestId('sign-undo'))
  expect(change).toHaveBeenLastCalledWith(null)
  expect(view.getByTestId('sign-undo')).toBeDisabled()
})

test('the typed method submits a discriminated value and requires confirmation to discard', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="recipient">
          <Field.Item>
            <Field.Label>Recipient</Field.Label>
            <SignaturePad label="Recipient" testID="sign" native="web" required />
          </Field.Item>
        </Field>
        <Field name="hidden" disabled>
          <SignaturePad label="Hidden" defaultValue={{ kind: 'typed', name: 'Sam' }} />
        </Field>
      </Form>
    )
  )
  const form = view.container.querySelector('form')!
  expect(view.getByTestId('sign-draw')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(view.getByTestId('sign-type'))
  expect(view.getByTestId('sign-draw')).toHaveAttribute('aria-pressed', 'false')
  expect(view.getByTestId('sign-type')).toHaveAttribute('aria-pressed', 'true')
  const input = view.getByRole('textbox', { name: 'Type your name' })
  fireEvent.change(input, { target: { value: '   ' } })
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  fireEvent.change(input, { target: { value: 'A. J. Lee' } })
  fireEvent.click(view.getByTestId('sign-draw'))
  expect(
    view.getByRole('group', { name: 'Discard the current signature?' })
  ).toBeVisible()
  fireEvent.click(view.getByTestId('sign-cancel'))
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { recipient: { kind: 'typed', name: 'A. J. Lee' } },
    expect.anything()
  )
  fireEvent.click(view.getByTestId('sign-draw'))
  fireEvent.click(view.getByTestId('sign-discard'))
  expect(view.queryByRole('textbox')).toBeNull()
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledTimes(1)
})

test('a refused stroke, clear or method change preserves the accepted ink', () => {
  const value: Signature = { kind: 'ink', strokes: [[{ x: 0.5, y: 0.5 }]] }
  const request = vi.fn()
  const scene = (readOnly = false) =>
    wrap(
      <SignaturePad
        testID="sign"
        label="Sign"
        value={value}
        readOnly={readOnly}
        onValueChange={request}
      />
    )
  const view = render(scene())
  draw(view.getByTestId('sign-surface'))
  expect(request).toHaveBeenCalledTimes(1)
  expect(view.getByTestId('sign-surface').querySelector('path')).toBeNull()
  fireEvent.click(view.getByTestId('sign-type'))
  fireEvent.click(view.getByTestId('sign-discard'))
  expect(request).toHaveBeenLastCalledWith(null)
  expect(view.queryByRole('textbox')).toBeNull()
  view.rerender(scene(true))
  expect(view.queryByRole('button')).toBeNull()
  expect(view.getByTestId('sign-surface').querySelector('circle')).toBeTruthy()
})

test('an owner reset dismisses the old discard prompt and re-enables the pen', () => {
  const change = vi.fn()
  const scene = (value: Signature | null) =>
    wrap(<SignaturePad label="Sign" testID="sign" value={value} onValueChange={change} />)
  const view = render(scene({ kind: 'ink', strokes: [[{ x: 0, y: 0 }]] }))
  fireEvent.click(view.getByTestId('sign-type'))
  expect(view.getByTestId('sign-discard')).toBeVisible()
  view.rerender(scene(null))
  expect(view.queryByTestId('sign-discard')).toBeNull()
  draw(view.getByTestId('sign-surface'))
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ kind: 'ink' }))
})

test('rejects a whole stroke at either budget while preserving endpoints', () => {
  const dot = { x: 0.5, y: 0.25 }
  const points = Array.from({ length: 16384 }, () => dot)
  expect(appendStroke([points], [dot])).toBe('limit')
  expect(appendStroke([], [])).toBe('capture')
  expect(
    simplify([
      { x: 0, y: 0 },
      { x: 0.5, y: 0.50001 },
      { x: 1, y: 1 },
    ])
  ).toEqual([
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ])
  const error = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <SignaturePad
        label="Sign"
        testID="sign"
        defaultValue={{ kind: 'ink', strokes: Array.from({ length: 128 }, () => [dot]) }}
        onError={error}
        onValueChange={change}
      />
    )
  )
  draw(view.getByTestId('sign-surface'))
  expect(error).toHaveBeenCalledExactlyOnceWith('limit')
  expect(change).not.toHaveBeenCalled()
  expect(view.getByTestId('sign-surface').querySelectorAll('circle')).toHaveLength(128)
})
