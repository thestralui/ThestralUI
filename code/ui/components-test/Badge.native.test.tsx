import { Badge } from '@thestralui/badge'
import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  supportsDynamicColorIOS,
  Text,
  Theme,
  ThestralUIProvider,
} from '@thestralui/core'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, expect, test } from 'vitest'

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
