import { Badge } from '@thestralui/private-ui/badge'
import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  supportsDynamicColorIOS,
  Text,
  Theme,
  ThestralUIProvider,
} from 'thestralui/styling'
import { ListItem } from 'thestralui'
import Module from 'node:module'
import { createElement, type ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI({
  ...defaultConfig,
  themes: {
    light: { background: '#ffffff', color: '#121212' },
    dark: { background: '#121212', color: '#eeeeee' },
    dark_teal: { background: '#003333', color: '#aaffee' },
  },
})
let tree: TestRenderer.ReactTestRenderer

async function renderBadges(children: ReactNode) {
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {children}
      </ThestralUIProvider>
    )
  })
}

afterEach(async () => {
  await act(async () => tree?.unmount())
})

function host(id: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
}

function label(id: string) {
  return host(id).find((node) => String(node.type) === 'Text')
}

function style(node: TestRenderer.ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

test('SwiftUI lists receive the badge on the original row and retain its modifiers', async () => {
  type RowProps = { children?: ReactNode; testID?: string; modifiers?: object[] }
  const SwiftText = (props: RowProps) => createElement('SwiftText', props)
  const SwiftLabel = (props: RowProps) => createElement('SwiftLabel', props)
  const badge = (value: string) => ({ $type: 'badge', value })
  const accessibilityValue = (value: string) => ({ $type: 'accessibilityValue', value })
  const swiftUI = vi.fn(() => ({ Text: SwiftText, Label: SwiftLabel }))
  const swiftUIModifiers = vi.fn(() => ({ badge, accessibilityValue }))
  const original = Module.prototype.require
  const hook = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
    this: Module,
    id: string
  ) {
    if (id === '@expo/ui/swift-ui') return swiftUI()
    if (id === '@expo/ui/swift-ui/modifiers') return swiftUIModifiers()
    return original.call(this, id)
  })

  const modifiers = [{ $type: 'accessibilityLabel', label: 'Saved items' }]
  let decorateBadge: React.ComponentProps<typeof Badge>['decorateBadge']
  function rows(count: number) {
    return (
      <>
        <Badge decorateBadge={decorateBadge} asChild count={count} overflowLabel="Many">
          <SwiftText testID="saved" modifiers={modifiers}>
            Saved
          </SwiftText>
        </Badge>
        <Badge
          decorateBadge={decorateBadge}
          asChild
          count={0}
          aria-label="No drafts"
          testID="drafts"
        >
          <SwiftLabel>Drafts</SwiftLabel>
        </Badge>
      </>
    )
  }
  try {
    ;({ decorateBadge } = await import('@thestralui/expo-ui/badge'))
    expect(swiftUI).not.toHaveBeenCalled()
    expect(swiftUIModifiers).not.toHaveBeenCalled()
    await renderBadges(rows(3))
    expect(swiftUI).toHaveBeenCalledTimes(1)
    expect(swiftUIModifiers).toHaveBeenCalledTimes(1)
  } finally {
    hook.mockRestore()
  }
  expect(host('saved').type).toBe('SwiftText')
  expect(host('saved').children).toEqual(['Saved'])
  expect(host('saved').props.modifiers).toEqual([...modifiers, badge('3')])
  expect(host('drafts').props.modifiers).toEqual([
    badge('0'),
    accessibilityValue('No drafts'),
  ])
  await act(async () => {
    tree.update(
      <ThestralUIProvider config={config} defaultTheme="light">
        {rows(120)}
      </ThestralUIProvider>
    )
  })
  expect(host('saved').props.modifiers).toEqual([
    ...modifiers,
    badge('Many'),
    accessibilityValue('120'),
  ])
  expect(modifiers).toHaveLength(1)
})

test('exposes the full native count and distinguishes named and decorative dots', async () => {
  await renderBadges(
    <>
      <Badge testID="count" count={124} />
      <Badge testID="localized-count" count={125} overflowLabel="Plus de 99" />
      <Badge testID="named-count" count={0} accessibilityLabel="No unread messages" />
      <Badge testID="dot" dot count={8}>
        Draft
      </Badge>
      <Badge testID="named-dot" dot accessibilityLabel="Available" />
      <Text nativeID="connection-state">Connected</Text>
      <Badge testID="linked-dot" dot accessibilityLabelledBy="connection-state" />
    </>
  )
  expect(host('count').props).toMatchObject({
    accessible: true,
    accessibilityLabel: '124',
    accessibilityRole: 'text',
    accessibilityLiveRegion: 'polite',
  })
  expect(style(host('count'))).toMatchObject({
    minWidth: 18,
    minHeight: 18,
    backgroundColor: '#ff383c',
  })
  expect(style(label('count'))).toMatchObject({
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 18,
  })
  expect(label('count').children).toEqual(['99+'])
  expect(host('localized-count').props.accessibilityLabel).toBe('125')
  expect(label('localized-count').children).toEqual(['Plus de 99'])
  expect(host('named-count').props.accessibilityLabel).toBe('No unread messages')
  expect(label('named-count').children).toEqual(['0'])
  expect(host('dot').props).toMatchObject({
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  })
  expect(host('dot').children).toHaveLength(0)
  expect(host('named-dot').props).toMatchObject({
    accessible: true,
    accessibilityLabel: 'Available',
    accessibilityRole: 'text',
    accessibilityLiveRegion: 'polite',
  })
  expect(host('named-dot').children).toHaveLength(0)
  expect(host('linked-dot').props).toMatchObject({
    accessible: true,
    accessibilityLabelledBy: 'connection-state',
    accessibilityRole: 'text',
    accessibilityLiveRegion: 'polite',
  })
})

test('resolves each appearance from its enclosing native theme', async () => {
  await renderBadges(
    <>
      <Badge testID="light">Draft</Badge>
      <Theme name="dark">
        <Badge testID="dark">Draft</Badge>
        <Theme name="teal">
          <Badge testID="solid" variant="solid">
            Draft
          </Badge>
          <Badge testID="soft" variant="soft">
            Draft
          </Badge>
          <Badge testID="outline" variant="outline">
            Draft
          </Badge>
        </Theme>
      </Theme>
    </>
  )
  expect(style(host('light')).backgroundColor).toEqual(
    supportsDynamicColorIOS
      ? { dynamic: { light: '#121212', dark: '#eeeeee' } }
      : '#121212'
  )
  expect(style(host('dark')).backgroundColor).toBe('#eeeeee')
  expect(style(host('solid')).backgroundColor).toBe('#aaffee')
  expect(style(label('solid')).color).toBe('#003333')
  expect(style(host('outline'))).toMatchObject({
    backgroundColor: 'transparent',
    borderTopColor: '#aaffee',
    borderTopWidth: 1,
  })
  expect(style(label('outline')).color).toBe('#aaffee')
  expect(style(label('soft')).color).toBe('#aaffee')
  expect(style(host('soft')).backgroundColor).toBe('rgba(170,255,238,0.15)')
})

test('sizes dots with the configured tokens and uses logical native overlay edges', async () => {
  await renderBadges(
    <>
      <Badge testID="small" dot size="small" placement="top-start" />
      <Badge testID="medium" dot />
      <Badge testID="large" dot size="large" placement="top-end" />
    </>
  )
  for (const [id, token] of [
    ['small', '1.5'],
    ['medium', '2'],
    ['large', '2.5'],
  ] as const) {
    const diameter = config.tokensParsed.size[token].val
    expect(style(host(id))).toMatchObject({
      width: diameter,
      height: diameter,
      borderTopLeftRadius: config.tokensParsed.radius.full.val,
    })
  }
  expect(style(host('small'))).toMatchObject({ top: 0, start: 0, position: 'absolute' })
  expect(style(host('large'))).toMatchObject({ top: 0, end: 0, position: 'absolute' })
  expect(style(host('medium')).position).not.toBe('absolute')
})

test('an iOS row count uses secondary text only in the trailing accessory', async () => {
  await renderBadges(
    <>
      <ListItem title="Saved" iconAfter={<Badge testID="accessory" count={3} />} />
      <ListItem title="Unread" icon={<Badge testID="leading" count={2} />} />
      <ListItem
        title="Custom"
        iconAfter={<Badge testID="rowColor" count={3} color="#aabbcc" />}
      />
      <ListItem
        title="Inbox"
        iconAfter={<Badge testID="overlay" count={8} placement="top-end" />}
      />
      <ListItem
        title="Notes"
        iconAfter={<Badge testID="custom" count={4} variant="outline" />}
      />
      <Theme name="dark">
        <ListItem title="All" iconAfter={<Badge testID="darkCount" count={124} />} />
      </Theme>
    </>
  )
  expect(style(host('accessory'))).toMatchObject({
    alignSelf: 'center',
    backgroundColor: 'transparent',
    paddingLeft: 0,
  })
  expect(style(label('accessory'))).toMatchObject({
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 400,
    color: 'rgba(0,0,0,0.5)',
  })
  expect(style(label('darkCount')).color).toBe('rgba(255,255,255,0.5)')
  expect(host('darkCount').props.accessibilityLabel).toBe('124')
  expect(label('darkCount').children).toEqual(['99+'])
  for (const id of ['leading', 'overlay']) {
    expect(style(host(id)).backgroundColor).toBe('#ff383c')
    expect(style(label(id)).fontSize).toBe(13)
  }
  expect(style(label('rowColor')).color).toBe('#aabbcc')
  expect(style(host('custom')).borderTopWidth).toBe(1)
})
