import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, styled, ThestralUIProvider } from '@thestralui/core'
import type { ReactElement } from 'react'
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer'
import { Button, Checkbox, Input, RadioGroup, Switch, View } from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
test('a styled gradient preserves horizontal endpoints in its native paint', async () => {
  const Shade = styled(LinearGradient, { position: 'absolute' })
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Shade colors={['#000', '#fff']} start={[0, 0]} end={[1, 0]} />
        </ThestralUIProvider>
      )
    })
    const gradients = tree!.root
      .findAll((node) => typeof node.type === 'string')
      .flatMap(
        (node) =>
          Object.assign({}, ...[node.props.style].flat(Infinity))
            .experimental_backgroundImage ?? []
      )
    expect(gradients.map((gradient) => gradient.direction)).toEqual(['90deg'])
  } finally {
    if (tree) await act(async () => tree!.unmount())
  }
})

type HostProps = {
  ref: (node: unknown) => void
  testID: string
  accessibilityLabel: string
}
type NativeCase = {
  name: string
  type: string
  content: (props: HostProps) => ReactElement
}
const cases: NativeCase[] = [
  { name: 'Button', type: 'View', content: (props) => <Button {...props}>Save</Button> },
  { name: 'Input', type: 'TextInput', content: (props) => <Input {...props} /> },
  { name: 'Checkbox', type: 'View', content: (props) => <Checkbox {...props} /> },
  {
    name: 'Switch',
    type: 'View',
    content: (props) => (
      <Switch {...props}>
        <Switch.Thumb />
      </Switch>
    ),
  },
  {
    name: 'RadioGroup.Item',
    type: 'View',
    content: (props) => (
      <RadioGroup>
        <RadioGroup.Item value="weekly" {...props} />
      </RadioGroup>
    ),
  },
]

async function assertNativeHost({ name, type, content }: NativeCase) {
  let current: unknown = null
  let tree: ReactTestRenderer | undefined
  const handles = new Set<object>()
  const props: HostProps = {
    ref: (node) => {
      current = node
    },
    testID: name,
    accessibilityLabel: 'Settings control',
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          {content(props)}
        </ThestralUIProvider>,
        {
          createNodeMock(element) {
            const handle = {}
            const { testID } = element.props as { testID?: string }
            if (element.type === type && testID === name) handles.add(handle)
            return handle
          },
        }
      )
    })
    const host = tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === name
    )
    expect(host.type).toBe(type)
    expect(host.props.accessibilityLabel).toBe(props.accessibilityLabel)
    expect(
      handles.has(current as object),
      name + ' ref must target its labeled native host'
    ).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
  expect(current).toBeNull()
}

test.each(cases)('$name points to its native host and detaches', assertNativeHost)
test('self-test rejects a native ref sent to a wrapper', async () => {
  await expect(
    assertNativeHost({
      name: 'broken',
      type: 'View',
      content: ({ ref, ...props }) => (
        <View ref={ref}>
          <Button {...props}>Save</Button>
        </View>
      ),
    })
  ).rejects.toThrow('ref must target its labeled native host')
})
