import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { focusFocusable, registerFocusable, useFocusable } from 'thestralui/unstyled'
import {
  Form,
  useFormRegistryContext,
  useFormContext,
} from '@thestralui/ui/components/forms/form/index'
import { useLayoutEffect, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function render(child: ReactNode) {
  const app = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('first-invalid focus never activates the associated control', async () => {
  const focus = vi.fn()
  const activate = vi.fn()
  const submit = vi.fn()
  let trigger: ReturnType<typeof useFormContext>['onSubmit']
  function InvalidControl() {
    const { onSubmit } = useFormContext()
    useLayoutEffect(() => {
      trigger = onSubmit
    }, [onSubmit])
    const { registerField } = useFormRegistryContext()
    useLayoutEffect(
      () => registerFocusable('terms', { focus, focusAndSelect: activate }),
      []
    )
    useLayoutEffect(
      () =>
        registerField('terms', {
          controlId: 'terms',
          controlRef: { current: null },
          getValue: () => false,
          validate() {},
          validityData: { state: { valid: false } },
        }),
      [registerField]
    )
    return null
  }
  await render(
    <Form onSubmit={submit}>
      <InvalidControl />
    </Form>
  )
  await act(async () => {
    trigger!()
  })
  expect(submit).not.toHaveBeenCalled()
  expect(activate).not.toHaveBeenCalled()
  expect(focus).toHaveBeenCalledOnce()
})

test('a focus method receives its own imperative handle', async () => {
  const receivers: unknown[] = []
  const handle = {
    focus() {
      receivers.push(this)
    },
  }
  function Editor() {
    const { ref } = useFocusable({ props: { id: 'recipient' } })
    useLayoutEffect(() => {
      ref(handle)
    }, [ref])
    return null
  }
  await render(<Editor />)
  focusFocusable('recipient')
  expect(receivers[0]).toBe(handle)
})

test('ref removal and id changes immediately release an editor', async () => {
  const handle = { focus: vi.fn() }
  function Editor({ id, attached }: { id?: string; attached: boolean }) {
    const { ref } = useFocusable({ props: { id } })
    useLayoutEffect(() => {
      if (!attached) return
      ref(handle)
      return () => {
        ref(null)
      }
    }, [ref, attached])
    return null
  }
  await render(<Editor id="search" attached />)
  focusFocusable('search')
  await render(<Editor id="search" attached={false} />)
  focusFocusable('search')
  expect(handle.focus).toHaveBeenCalledTimes(1)
  await render(<Editor id="search" attached />)
  await render(<Editor attached />)
  focusFocusable('search')
  expect(handle.focus).toHaveBeenCalledTimes(1)
})
