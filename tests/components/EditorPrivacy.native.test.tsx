import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const system = android ? 'MaterialTextFieldView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined
async function render(child: React.ReactNode) {
  const app = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('password type matching ignores case in system and drawn editors', async () => {
  const root = await render(
    <>
      <Input native type="PassWord" />
      <Input type="PASSWORD" />
    </>
  )
  expect(root.findByType(system as never).props.configuration).toMatchObject({
    secureTextEntry: true,
    autoComplete: 'current-password',
    textContentType: 'password',
  })
  expect(root.findByType('TextInput' as never).props.secureTextEntry).toBe(true)
})

test('an explicit legacy editable=false locks both mobile editor paths', async () => {
  const change = vi.fn()
  const legacy = { editable: false, onChangeText: change }
  const root = await render(
    <>
      <Input native {...legacy} />
      <Input {...legacy} />
    </>
  )
  const platform = root.findByType(system as never)
  const drawn = root.findByType('TextInput' as never)
  expect(platform.props.configuration.readOnly).toBe(true)
  expect(drawn.props.editable).toBe(false)
  await act(async () => {
    platform.props.onInputChange({ nativeEvent: { value: 'blocked' } })
    drawn.props.onChangeText('blocked')
  })
  expect(change).not.toHaveBeenCalled()
})

test('a hidden input never creates an editor or exposes its value to the view hierarchy', async () => {
  const root = await render(
    <>
      <Input native type="hidden" value="secret" />
      <Input type="HIDDEN" value="secret" />
    </>
  )
  expect(root.findAllByType(system as never)).toHaveLength(0)
  expect(root.findAllByType('TextInput' as never)).toHaveLength(0)
  expect(JSON.stringify(tree!.toJSON())).not.toContain('secret')
})

if (android) {
  test('a Material autofill opt-out takes priority over a conflicting hint', async () => {
    const root = await render(
      <>
        <Input native importantForAutofill="no" autoComplete="email" />
        <Input native importantForAutofill="noExcludeDescendants" type="password" />
      </>
    )
    expect(
      root
        .findAllByType(system as never)
        .map((node) => node.props.configuration.autoComplete)
    ).toEqual(['off', 'off'])
  })
}

test('an uncontrolled draft survives moving between system and multiline editors', async () => {
  const scene = (rows: number) => <Input native rows={rows} defaultValue="original" />
  const root = await render(scene(1))
  const field = () => root.findByType(system as never)
  await act(async () =>
    field().props.onInputChange({ nativeEvent: { value: 'new draft' } })
  )
  await render(scene(4))
  const multiline = root.findByType('TextInput' as never)
  expect(multiline.props.defaultValue).toBe('new draft')
  await act(async () => multiline.props.onChangeText('more edits'))
  await render(scene(1))
  expect(field().props.configuration.value).toBe('more edits')
})

if (android) {
  test('secure Material phone inputs keep the keypad while the drawn editor uses the safe fallback', async () => {
    const root = await render(
      <>
        <Input native secureTextEntry type="tel" />
        <Input native type="password" keyboardType="phone-pad" />
        <Input native type="tel" />
        <Input native secureTextEntry inputMode="tel" />
        <Input secureTextEntry inputMode="tel" />
      </>
    )
    const fields = root
      .findAllByType(system as never)
      .map(({ props }) => props.configuration)
    expect(fields.slice(0, 2)).toEqual([
      expect.objectContaining({ secureTextEntry: true, keyboardType: 'phone-pad' }),
      expect.objectContaining({ secureTextEntry: true, keyboardType: 'phone-pad' }),
    ])
    expect(fields[2].keyboardType).toBe('phone-pad')
    expect(fields[3]).toMatchObject({ secureTextEntry: true, keyboardType: 'phone-pad' })
    const drawn = root.findByType('TextInput' as never)
    expect(drawn.props.secureTextEntry).toBe(true)
    expect(drawn.props.keyboardType).toBe('default')
    expect(drawn.props.inputMode).not.toBe('tel')
  })
}

test('private multiline requests never use an editor that displays the password', async () => {
  const root = await render(
    <>
      <TextArea type="password" />
      <TextArea native type="password" />
      <Input rows={3} secureTextEntry />
      <TextArea testID="public" />
    </>
  )
  const hosts = root.findAllByType('TextInput' as never)
  expect(hosts.find((host) => host.props.testID === 'public')?.props.multiline).toBe(true)
  const privateFields = hosts.filter((host) => host.props.testID !== 'public')
  expect(privateFields).toHaveLength(2)
  for (const field of privateFields) {
    expect(field.props.secureTextEntry).toBe(true)
    expect(field.props.multiline).toBe(false)
    expect(field.props.numberOfLines).toBeUndefined()
  }
  expect(root.findByType(system as never).props.configuration.secureTextEntry).toBe(true)
})

test('a canceled Enter cannot submit through a mobile keyboard action', async () => {
  const submit = vi.fn()
  const key = vi.fn().mockImplementationOnce((event) => event.preventDefault())
  const root = await render(<Input native onKeyDown={key} onSubmitEditing={submit} />)
  const editor = root.findByType('TextInput' as never)
  const event = { nativeEvent: { text: 'draft' }, preventDefault: vi.fn() }
  editor.props.onSubmitEditing(event)
  expect(submit).not.toHaveBeenCalled()
  expect(event.preventDefault).toHaveBeenCalledOnce()
  editor.props.onSubmitEditing({ nativeEvent: { text: 'final' } })
  expect(submit).toHaveBeenCalledExactlyOnceWith({ nativeEvent: { text: 'final' } })
  expect(key).toHaveBeenCalledTimes(2)
})

test('Enter reported by both native key press and submit runs the key handler once', async () => {
  const submit = vi.fn()
  const key = vi.fn().mockImplementationOnce((event) => event.preventDefault())
  const root = await render(<Input native onKeyDown={key} onSubmitEditing={submit} />)
  const editor = root.findByType('TextInput' as never)
  const enter = () => {
    editor.props.onKeyPress({ nativeEvent: { key: 'Enter' } })
    editor.props.onSubmitEditing({ nativeEvent: { text: 'draft' } })
  }
  enter()
  expect(submit).not.toHaveBeenCalled()
  expect(key).toHaveBeenCalledOnce()
  enter()
  expect(submit).toHaveBeenCalledOnce()
  expect(key).toHaveBeenCalledTimes(2)
})

test('a canceled mobile key does not suppress a new record’s keyboard action', async () => {
  const submit = vi.fn()
  const key = vi.fn().mockImplementationOnce((event) => event.preventDefault())
  const scene = (id: string) => (
    <Input native id={id} onKeyDown={key} onSubmitEditing={submit} />
  )
  const root = await render(scene('first'))
  const editor = () => root.findByType('TextInput' as never)
  editor().props.onKeyPress({ nativeEvent: { key: 'Enter' } })
  await render(scene('second'))
  editor().props.onSubmitEditing({ nativeEvent: { text: 'new' } })
  expect(submit).toHaveBeenCalledExactlyOnceWith({ nativeEvent: { text: 'new' } })
  expect(key).toHaveBeenCalledTimes(2)
})
