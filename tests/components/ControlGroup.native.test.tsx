import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Button, Group } from 'thestralui'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: { ...registry, ThestralGlass: { controlGroups: true } },
  })
})

test('a ControlGroup activates ordinary actions without retaining a selection', () => {
  const press = vi.fn()
  const buttons = (
    <>
      <Group.Item>
        <Button native onPress={press}>
          Save
        </Button>
      </Group.Item>
      <Group.Item>
        <Button native disabled onPress={press}>
          Share
        </Button>
      </Group.Item>
    </>
  ).props.children
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Group orientation="horizontal">{buttons}</Group>
      <Group orientation="vertical">{buttons}</Group>
      <Group orientation="horizontal" gap={8}>
        {buttons}
      </Group>
    </ThestralUIProvider>
  )
  const hosts = app.root.findAllByType('SystemControlGroupView' as never)
  expect(hosts).toHaveLength(1)
  const group = hosts[0].props
  expect(group.actions).toEqual([
    { title: 'Save', disabled: false },
    { title: 'Share', disabled: true },
  ])
  for (const index of [0, 0, 1, 3]) group.onGroupAction({ nativeEvent: { index } })
  expect(press).toHaveBeenCalledTimes(2)
})
