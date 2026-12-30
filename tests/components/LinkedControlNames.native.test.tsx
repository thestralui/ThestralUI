import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { Label } from '@thestralui/ui/components/typography/label/index'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Switch: 'Switch',
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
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

test('native names follow late labels, text changes and detach without overriding explicit names', async () => {
  const scene = (caption?: string) => (
    <>
      <Input native id="city" testID="editor" />
      {caption && <Label htmlFor="city">{caption}</Label>}
      <Label htmlFor="name">Your name</Label>
      <Input id="name" accessibilityLabel="Legal name" testID="name" />
    </>
  )
  const root = await render(scene())
  const system = () =>
    root.findByType((android ? 'MaterialTextFieldView' : 'SystemInputView') as never)
      .props.configuration
  expect(system().label).toBeUndefined()
  await render(scene('City'))
  expect(system().label).toBe('City')
  await render(scene('Ville'))
  expect(system().label).toBe('Ville')
  await render(scene())
  expect(system().label).toBeUndefined()
  expect(root.findByType('TextInput' as never).props.accessibilityLabel).toBe(
    'Legal name'
  )
})

test('a linked caption names drawn checkbox, switch, radio and select targets', async () => {
  const root = await render(
    <>
      <Label htmlFor="ok">Accept</Label>
      <Checkbox id="ok" testID="ok" />
      <Label htmlFor="reminder">Reminders</Label>
      <Switch id="reminder" testID="reminder" />
      <Label htmlFor="day">Daily</Label>
      <RadioGroup>
        <RadioGroup.Item id="day" testID="day" value="d" />
      </RadioGroup>
      <Label htmlFor="team">Team</Label>
      <Select id="team">
        <Select.Trigger testID="team" />
      </Select>
    </>
  )
  for (const [id, label] of Object.entries({
    ok: 'Accept',
    reminder: 'Reminders',
    day: 'Daily',
    team: 'Team',
  })) {
    const host = root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    )
    expect(host.props.accessibilityLabel ?? host.props['aria-label'], id).toBe(label)
  }
})

test('a linked caption reaches system controls, including the single choice picker', async () => {
  const root = await render(
    <>
      <Label htmlFor="ok">Accept</Label>
      <Checkbox native id="ok" />
      <Label htmlFor="reminder">Reminders</Label>
      <Switch native id="reminder" />
      <Label htmlFor="day">Daily</Label>
      <RadioGroup native>
        <RadioGroup.Item id="day" value="d" />
      </RadioGroup>
      <Label htmlFor="team">Team</Label>
      <Select native id="team">
        <Select.Item value="a">Alpha</Select.Item>
      </Select>
    </>
  )
  const hosts = root.findAll(
    (node) =>
      typeof node.type === 'string' &&
      (node.props.configuration?.kind || Object.is(node.type, 'Switch'))
  )
  const names = hosts.map(
    ({ props }) =>
      props.configuration?.accessibilityLabel ??
      props.configuration?.label ??
      props.accessibilityLabel
  )
  expect(names).toEqual(['Accept', 'Reminders', 'Daily', 'Team'])
})
