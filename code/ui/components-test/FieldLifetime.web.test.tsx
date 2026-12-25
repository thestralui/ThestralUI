import { cleanup, act, render, waitFor } from '@testing-library/react'
import { createThestralUI, styled, ThestralUIProvider } from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { Field, useFieldControl, useFieldState } from '@thestralui/field'
import { Label } from '@thestralui/label'
import { Checkbox } from '@thestralui/checkbox'
import { useLayoutEffect, useRef } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: React.ReactNode) => (
  <ThestralUIProvider disableInjectCSS config={config}>
    {children}
  </ThestralUIProvider>
)
afterEach(cleanup)
const controls = new Map<string, ReturnType<typeof useFieldControl>>()
function Editor({ name, read }: { name: string; read?: () => unknown }) {
  const control = useFieldControl()
  const { registerControl } = control
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(
    () => registerControl({ controlRef: ref, getValue: read }),
    [registerControl, read]
  )
  useLayoutEffect(() => {
    controls.set(name, control)
  })
  return <input {...control.ariaProps} ref={ref} />
}
function State() {
  const state = useFieldState()
  return <output>{JSON.stringify([state.focused, state.filled, state.value])}</output>
}
test('Field SSR links the real label, description and active error before registration', () => {
  const html = renderToString(
    wrap(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Field.Description>Private</Field.Description>
        <Editor name="mail" />
        <Field.Error>Invalid</Field.Error>
      </Field>
    )
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const input = doc.querySelector('input')!
  expect(doc.getElementById(input.getAttribute('aria-labelledby')!)?.textContent).toBe(
    'Email'
  )
  expect(
    input
      .getAttribute('aria-describedby')
      ?.split(' ')
      .map((id) => doc.getElementById(id)?.textContent)
  ).toEqual(['Private', 'Invalid'])
})
test('Field.Item SSR points to the ID rendered on the item label', () => {
  const html = renderToString(
    wrap(
      <Field>
        <Field.Item>
          <Field.Label>Office</Field.Label>
          <Editor name="office" />
        </Field.Item>
      </Field>
    )
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  expect(
    doc.getElementById(doc.querySelector('input')!.getAttribute('aria-labelledby')!)
      ?.textContent
  ).toBe('Office')
})
test('named Field style context exposes the live invalid variant', () => {
  const ErrorText = styled(Field.Error, {
    variants: { invalid: { true: { opacity: 0.25 } } },
  })
  const view = render(
    wrap(
      <Field invalid>
        <ErrorText disableClassName>Incorrect</ErrorText>
      </Field>
    )
  )
  expect(getComputedStyle(view.getByText('Incorrect')).opacity).toBe('0.25')
})
test('a late blur cannot clear another item and removal retains only surviving drafts', () => {
  const tree = (show: boolean) =>
    wrap(
      <Field>
        <Field.Item>
          <Editor name="a" />
        </Field.Item>
        {show && (
          <Field.Item>
            <Editor name="b" />
          </Field.Item>
        )}
        <State />
      </Field>
    )
  const view = render(tree(true))
  const a = controls.get('a')!,
    b = controls.get('b')!
  act(() => {
    a.onFocus()
    a.onChange('draft')
    b.onFocus()
    a.onBlur('stale')
  })
  expect(view.container.querySelector('output')!.textContent).toBe('[true,true,"draft"]')
  view.rerender(tree(false))
  expect(view.container.querySelector('output')!.textContent).toBe('[false,true,"draft"]')
})
test('a live getter refreshes filled state after a controlled edit', () => {
  let value = ''
  const read = () => value
  const tree = () =>
    wrap(
      <Field>
        <Editor name="x" read={read} />
        <State />
      </Field>
    )
  const view = render(tree())
  value = 'external'
  view.rerender(tree())
  expect(view.container.querySelector('output')!.textContent).toBe(
    '[false,true,"external"]'
  )
})
test('label targets can mount late and caller-owned IDs survive hydration and cleanup', async () => {
  const tree = (label: boolean, show: boolean) =>
    wrap(
      <>
        {label && (
          <Label id="caption" htmlFor="late">
            Caption
          </Label>
        )}
        {show && <div id="late" aria-labelledby="other" />}
      </>
    )
  const view = render(tree(true, false))
  view.rerender(tree(true, true))
  const node = view.container.querySelector('#late')!
  await waitFor(() => expect(node.getAttribute('aria-labelledby')).toBe('caption other'))
  view.rerender(tree(true, false))
  await waitFor(() => expect(node.getAttribute('aria-labelledby')).toBe('other'))
  const sibling = (show: boolean) =>
    wrap(
      <>
        {show && (
          <Label id="mine" htmlFor="host">
            Mine
          </Label>
        )}
        <div id="host" aria-labelledby="mine mine-suffix" />
      </>
    )
  view.rerender(sibling(true))
  const host = view.container.querySelector('#host')!
  expect(host.getAttribute('aria-labelledby')).toBe('mine mine-suffix')
  view.rerender(sibling(false))
  expect(host.getAttribute('aria-labelledby')).toBe('mine mine-suffix')
})
test('SSR associates the sibling label with the labelable checkbox button', () => {
  const html = renderToString(
    wrap(
      <>
        <Label htmlFor="accept">Accept</Label>
        <Checkbox id="accept" />
      </>
    )
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  expect(doc.querySelector('label')?.control).toBe(doc.querySelector('[role=checkbox]'))
  expect(doc.querySelector('[role=checkbox]')?.tagName).toBe('BUTTON')
})
