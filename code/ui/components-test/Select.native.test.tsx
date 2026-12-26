/// <reference path="./fixtureTypes.d.ts" />
import { Adapt } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Input } from '@thestralui/input'
import { PortalProvider } from '@thestralui/portal'
import { Select } from '@thestralui/select'
import { Sheet } from '@thestralui/sheet'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

async function renderSelect(element: React.ReactElement) {
  let rendered: TestRenderer.ReactTestRenderer | null = null

  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <PortalProvider shouldAddRootHost>{element}</PortalProvider>
      </ThestralUIProvider>
    )
  })

  return rendered!
}

function hasDisplayNone(style: any) {
  if (!style) return false
  if (Array.isArray(style)) {
    return style.some(hasDisplayNone)
  }
  return style.display === 'none'
}

function isHidden(node: TestRenderer.ReactTestInstance) {
  let current: TestRenderer.ReactTestInstance | null = node
  while (current) {
    if (current.props.display === 'none' || hasDisplayNone(current.props.style)) {
      return true
    }
    current = current.parent
  }
  return false
}

function visibleTextExists(rendered: TestRenderer.ReactTestRenderer, text: string) {
  return (
    rendered.root.findAll((node) => {
      const children = node.props.children
      const hasText = Array.isArray(children)
        ? children.includes(text)
        : children === text
      return hasText && !isHidden(node)
    }).length > 0
  )
}

describe('Select native content', () => {
  test('an adapted filter placeholder cannot name the native picker', async () => {
    const page = await renderSelect(
      <Select native>
        <Adapt when>
          <Input placeholder="Filter names" />
        </Adapt>
        <Select.Trigger>
          <Select.Value placeholder="Choose person" />
        </Select.Trigger>
        <Select.Item value="ann">Ann</Select.Item>
      </Select>
    )
    try {
      const picker = page.root.findByType('SystemInputView' as never)
      expect(picker.props.configuration).toMatchObject({
        label: 'Choose person',
        placeholder: 'Choose person',
      })
    } finally {
      await act(async () => page.unmount())
    }
  })

  test('does not render closed items through the native portal fallback', async () => {
    const rendered = await renderSelect(
      <Select value="">
        <Select.Trigger>
          <Select.Value placeholder="Search..." />
        </Select.Trigger>

        <Adapt when="sm">
          <Sheet>
            <Sheet.Container>
              <Sheet.Background />
              <Adapt.Contents />
            </Sheet.Container>
            <Sheet.Overlay />
          </Sheet>
        </Adapt>

        <Select.Content>
          <Select.Viewport>
            <Select.Item value="apple">
              <Select.ItemText>Apple</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    )

    expect(visibleTextExists(rendered, 'Apple')).toBe(false)
  })

  test('renders the selected item label while closed', async () => {
    const rendered = await renderSelect(
      <Select value="apple">
        <Select.Trigger>
          <Select.Value placeholder="Search..." />
        </Select.Trigger>

        <Select.Content>
          <Select.Viewport>
            <Select.Item value="apple">
              <Select.ItemText>Apple</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    )

    expect(visibleTextExists(rendered, 'Apple')).toBe(true)
    expect(visibleTextExists(rendered, 'apple')).toBe(false)
  })
})

test('an explicit picker size changes its native minimum height', async () => {
  const measure = async (size: 'sm' | 'xl') => {
    const page = await renderSelect(
      <Select native size={size}>
        <Select.Trigger />
        <Select.Item value="tea">Tea</Select.Item>
      </Select>
    )
    try {
      const host = page.root.find(
        (node) => typeof node.type === 'string' && node.props.configuration?.kind
      )
      const style = Object.assign({}, ...[host.props.style].flat(Infinity))
      return style.minHeight ?? style.height
    } finally {
      await act(async () => page.unmount())
    }
  }
  const sm = await measure('sm')
  expect(await measure('xl')).toBeGreaterThan(sm)
})
