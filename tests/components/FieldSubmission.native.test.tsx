import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  Field,
  useFieldControl,
  type FieldControlRegistration,
  type FieldValidator,
} from '@thestralui/ui/components/forms/field/index'
import { Fieldset } from 'thestralui'
import { Form, useFormContext } from '@thestralui/ui/components/forms/form/index'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const controls = new Map<string, ReturnType<typeof useFieldControl>>()
let trigger: ReturnType<typeof useFormContext>['onSubmit']
function Editor({
  id,
  value,
  required,
  getValue,
}: Omit<FieldControlRegistration, 'controlRef'> & { id: string }) {
  const control = useFieldControl()
  const { registerControl } = control
  const ref = useRef(null)
  const { onSubmit } = useFormContext()
  useLayoutEffect(
    () => registerControl({ id, controlRef: ref, value, required, getValue }),
    [registerControl, id, value, required, getValue]
  )
  useLayoutEffect(() => {
    trigger = onSubmit
    controls.set(id, control)
  })
  return null
}
async function render(
  child: ReactNode,
  validate?: FieldValidator,
  disabled = false,
  locked = false
) {
  const submit = vi.fn()
  const app = (
    <ThestralUIProvider config={config}>
      <Form onSubmit={submit}>
        <Fieldset disabled={locked}>
          <Field name="answer" validate={validate} disabled={disabled}>
            {child}
          </Field>
        </Fieldset>
      </Form>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return submit
}
async function send() {
  await act(async () => {
    trigger!()
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  controls.clear()
})

test('scalar registrations validate and submit their latest draft', async () => {
  const validate = vi.fn(() => null)
  const submit = await render(<Editor id="title" value="original" />, validate)
  await act(async () => controls.get('title')!.onChange('updated'))
  await send()
  expect(validate).toHaveBeenCalledWith('updated', { answer: 'updated' })
  expect(submit.mock.calls[0][0]).toEqual({ answer: 'updated' })
})

test('groups submit each eligible item in registration order', async () => {
  const validate = vi.fn(() => null)
  const submit = await render(
    <>
      <Field.Item>
        <Editor id="a" value="first" />
      </Field.Item>
      <Field.Item disabled>
        <Editor id="b" value="omit" />
      </Field.Item>
      <Field.Item>
        <Editor id="c" value="third" />
      </Field.Item>
    </>,
    validate
  )
  await act(async () => controls.get('a')!.onChange('changed'))
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ answer: ['changed', 'third'] })
  expect(validate).toHaveBeenCalledWith(['changed', 'third'], {
    answer: ['changed', 'third'],
  })
})

test('a controlled null cannot fall back to the previously accepted value', async () => {
  let value: string | null = 'original'
  const submit = await render(<Editor required id="title" getValue={() => value} />)
  value = null
  await send()
  expect(submit).not.toHaveBeenCalled()
})

test('required applies to the item that owns it', async () => {
  const submit = await render(
    <>
      <Field.Item>
        <Editor id="first" value="" required />
      </Field.Item>
      <Field.Item>
        <Editor id="last" value="filled" />
      </Field.Item>
    </>
  )
  await send()
  expect(submit).not.toHaveBeenCalled()
  await act(async () => controls.get('first')!.onChange('ready'))
  await send()
  expect(submit).toHaveBeenCalledOnce()
})

test.each([false, true])(
  'a schema issue without a message blocks submission (async %s)',
  async (asyncValidation) => {
    const invalid = { issues: [{ message: '' }] }
    const submit = await render(<Editor id="title" value="original" />, {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: () => (asyncValidation ? Promise.resolve(invalid) : invalid),
      },
    })
    await send()
    expect(submit).not.toHaveBeenCalled()
  }
)

test('an async schema submits only after accepting the current draft', async () => {
  let release!: () => void
  const submit = await render(<Editor id="title" value="original" />, {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: (value) =>
        new Promise<{ value: unknown }>((resolve) => {
          release = () => resolve({ value })
        }),
    },
  })
  await send()
  expect(submit).not.toHaveBeenCalled()
  await act(async () => {
    release()
  })
  expect(submit).toHaveBeenCalledOnce()
})

test('a field can be re-enabled without re-registering its editor', async () => {
  const editor = <Editor id="title" value="present" />
  await render(editor, undefined, true)
  expect(controls.get('title')!.disabled).toBe(true)
  const submit = await render(editor)
  expect(controls.get('title')!.disabled).toBe(false)
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ answer: 'present' })
})

test('disabled fieldsets exclude their required registrations from validation and submission', async () => {
  const validate = vi.fn(() => 'invalid')
  const submit = await render(
    <Editor id="title" required value="" />,
    validate,
    false,
    true
  )
  await send()
  expect(validate).not.toHaveBeenCalled()
  expect(submit.mock.calls[0][0]).toEqual({})
})
