import { cleanup, act, render, waitFor } from '@testing-library/react'
import { createThestralUI, styled, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  Field,
  useFieldControl,
  useFieldState,
} from '@thestralui/ui/components/forms/field/index'
import { Label, useLabelContext } from '@thestralui/ui/components/typography/label/index'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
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
  expect(doc.querySelector('label')?.control).toBe(input)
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
test('a server-rendered caption targets only the first sibling editor', () => {
  const html = renderToString(
    wrap(
      <Field>
        <Field.Label>Contact</Field.Label>
        <Editor name="home" />
        <Editor name="work" />
      </Field>
    )
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const [home, work] = doc.querySelectorAll('input')
  expect(doc.querySelector('label')?.control).toBe(home)
  expect(work.id).not.toBe(home.id)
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
test.each(['focus', 'draft'])(
  'removing a peer only changes its own %s state',
  (aspect) => {
    const scene = (both: boolean) =>
      wrap(
        <Field>
          <Field.Item>
            <Editor name="survivor" />
          </Field.Item>
          {both && (
            <Field.Item>
              <Editor name="departing" />
            </Field.Item>
          )}
          <State />
        </Field>
      )
    const view = render(scene(true))
    const state = () => JSON.parse(view.getByRole('status').textContent!)
    if (aspect === 'focus') {
      act(() => controls.get('departing')!.onFocus())
      expect(state()[0]).toBe(true)
    } else {
      act(() => controls.get('survivor')!.onChange('keep'))
      expect(state()[2]).toBe('keep')
    }
    view.rerender(scene(false))
    if (aspect === 'focus') expect(state()[0]).toBe(false)
    else expect(state().slice(1)).toEqual([true, 'keep'])
  }
)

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
test('label targets can mount late and caller-owned IDs survive cleanup', async () => {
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

  view.rerender(tree(true, true))
  const reordered = view.container.querySelector('#late')!
  expect(reordered.getAttribute('aria-labelledby')).toBe('caption other')
  // The caller can move a longer ID ahead of the token owned by Label.
  reordered.setAttribute('aria-labelledby', 'caption-extra caption other')
  view.rerender(tree(false, true))
  expect(reordered.getAttribute('aria-labelledby')).toBe('caption-extra other')
})
test('hydrating a caller-owned label token neither duplicates it nor takes ownership', async () => {
  const tree = (show: boolean) =>
    wrap(
      <>
        {show && (
          <Label id="caption" htmlFor="target">
            Caption
          </Label>
        )}
        <div id="target" aria-labelledby="first caption caption-other" />
      </>
    )
  const container = document.body.appendChild(document.createElement('div'))
  container.innerHTML = renderToString(tree(true))
  const target = container.querySelector('#target')!
  const errors: unknown[] = []
  let root!: ReturnType<typeof hydrateRoot>
  try {
    await act(async () => {
      root = hydrateRoot(container, tree(true), {
        onRecoverableError: (e) => errors.push(e),
      })
    })
    expect(errors).toEqual([])
    expect(container.querySelector('#target')).toBe(target)
    expect(target.getAttribute('aria-labelledby')).toBe('first caption caption-other')
    await act(async () => root.render(tree(false)))
    expect(target.getAttribute('aria-labelledby')).toBe('first caption caption-other')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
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

test('a delayed caption host associates its existing target when the ref attaches', async () => {
  let reveal!: (visible: boolean) => void
  function Caption({ ref, children, id }: React.ComponentPropsWithRef<'label'>) {
    const [visible, setVisible] = useState(false)
    useLayoutEffect(() => {
      reveal = setVisible
    }, [])
    return visible ? (
      <label id={id} ref={ref}>
        {children}
      </label>
    ) : null
  }
  const view = render(
    wrap(
      <>
        <Label id="caption" htmlFor="existing" asChild>
          <Caption>Caption</Caption>
        </Label>
        <div id="existing" />
      </>
    )
  )
  const target = view.container.querySelector('#existing')!
  expect(target.hasAttribute('aria-labelledby')).toBe(false)
  act(() => reveal(true))
  await waitFor(() => expect(target.getAttribute('aria-labelledby')).toBe('caption'))
  act(() => reveal(false))
  await waitFor(() => expect(target.hasAttribute('aria-labelledby')).toBe(false))
})

test('a caption cannot activate an editor after its registration is released', () => {
  const target = document.createElement('button')
  document.body.append(target)
  const press = vi.spyOn(target, 'click')
  let activate!: () => void
  function Registration() {
    useLabelContext(target)
    return null
  }
  function Caption({
    onPress,
    ...props
  }: React.ComponentPropsWithRef<'span'> & {
    onPress?: (event: { isTrusted: boolean; target: HTMLElement }) => void
  }) {
    useLayoutEffect(() => {
      activate = () => onPress?.({ isTrusted: true, target: document.body })
    }, [onPress])
    return <span {...props} />
  }
  const scene = (registered: boolean) =>
    wrap(
      <Label asChild>
        <Caption>Caption{registered && <Registration />}</Caption>
      </Label>
    )
  try {
    const view = render(scene(true))
    act(activate)
    expect(press).toHaveBeenCalledOnce()
    view.rerender(scene(false))
    act(activate)
    expect(press).toHaveBeenCalledOnce()
  } finally {
    target.remove()
  }
})

test('Field reconciles a controlled editor after its passive effect, including declined edits', () => {
  function Controlled({ value }: { value: string }) {
    const live = useRef(value)
    useEffect(() => {
      live.current = value
    }, [value])
    const read = useCallback(() => live.current, [])
    return <Editor name="controlled" read={read} />
  }
  const scene = (value: string) =>
    wrap(
      <Field>
        <Controlled value={value} />
        <State />
      </Field>
    )
  const view = render(scene('present'))
  view.rerender(scene(''))
  expect(view.getByRole('status').textContent).toBe('[false,false,""]')
  act(() => controls.get('controlled')!.onChange('declined'))
  view.rerender(scene(''))
  expect(view.getByRole('status').textContent).toBe('[false,false,""]')
})

test('Field keeps direct label and description references in authored order on updates', () => {
  const scene = (ids: string[], disabled = false) =>
    wrap(
      <Field invalid>
        <Field.Item disabled={disabled}>
          {ids.map((id) => (
            <Field.Label key={id} id={id}>
              {id}
            </Field.Label>
          ))}
          <Editor name="names" />
          {ids.map((id) => (
            <Field.Description key={id} id={id + '-hint'}>
              {id}
            </Field.Description>
          ))}
          <Field.Error id="error">Invalid</Field.Error>
        </Field.Item>
      </Field>
    )
  const server = new DOMParser().parseFromString(
    renderToString(scene(['only'], true)),
    'text/html'
  )
  expect(server.querySelector('input')!.getAttribute('aria-describedby')).toBe(
    'only-hint'
  )
  expect(server.getElementById('error')).toBeNull()
  const view = render(scene(['first', 'last']))
  const control = view.getByRole('textbox')
  expect(control.getAttribute('aria-labelledby')).toBe('first last')
  expect(control.getAttribute('aria-describedby')).toBe('first-hint last-hint error')
  view.rerender(scene(['last', 'first'], true))
  expect(control.getAttribute('aria-labelledby')).toBe('last first')
  expect(control.getAttribute('aria-describedby')).toBe('last-hint first-hint')
  expect(view.queryByText('Invalid')).toBeNull()
  view.rerender(scene([]))
  expect(control.hasAttribute('aria-labelledby')).toBe(false)
  expect(control.getAttribute('aria-describedby')).toBe('error')
})

test('a live getter can return a copy of a multi-select value', () => {
  let selected = ['one']
  const read = () => [...selected]
  const scene = () =>
    wrap(
      <Field>
        <Editor name="array" read={read} />
        <State />
      </Field>
    )
  const view = render(scene())
  expect(view.getByRole('status').textContent).toBe('[false,true,["one"]]')
  selected = []
  view.rerender(scene())
  expect(view.getByRole('status').textContent).toBe('[false,false,[]]')
})
