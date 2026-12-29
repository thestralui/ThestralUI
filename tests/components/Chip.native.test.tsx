import { Chip, TagGroup } from '@thestralui/private-ui/chip'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI, isAndroid } from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import type { ReactElement } from 'react'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'
import { afterEach, expect, it, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
let tree: TestRenderer.ReactTestRenderer

async function mount(content: ReactElement) {
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {content}
      </ThestralUIProvider>
    )
  })
}

afterEach(async () => {
  await act(async () => tree.unmount())
})

function control(label: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.accessibilityLabel === label
  )
}

async function press(control: ReactTestInstance) {
  await act(async () => {
    control.props.onResponderGrant(pressEvent())
    control.props.onResponderRelease(pressEvent())
  })
}

it('exposes separate accessible native controls for selection and removal', async () => {
  const remove = vi.fn()
  const change = vi.fn()
  await mount(
    <Chip
      accessibilityLabel="Mint"
      accessibilityState={{ busy: true }}
      size="xs"
      defaultSelected
      onSelectedChange={change}
      onRemove={remove}
      removeLabel="Clear mint"
      messages={{ removeMark: '−' }}
    >
      Mint
    </Chip>
  )
  const chip = control('Mint')
  const close = control('Clear mint')
  expect(chip.props).toMatchObject({
    accessibilityRole: 'button',
    accessible: true,
    accessibilityState: { busy: true, selected: true },
  })
  expect(close.props.accessibilityRole).toBe('button')
  const mark = close.find(
    (node) =>
      typeof node.type === 'string' &&
      node.children.includes('−') &&
      node.props.accessible === false
  )
  expect(mark.children).toContain('−')
  for (const target of [chip, close]) {
    const style = Object.assign({}, ...[target.props.style].flat(Infinity))
    expect(style.minWidth).toBeGreaterThanOrEqual(44)
    expect(style.minHeight).toBeGreaterThanOrEqual(44)
  }
  await press(close)
  expect(remove).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
  await press(chip)
  expect(change).toHaveBeenCalledWith(false)
  expect(control('Mint').props.accessibilityState.selected).toBe(false)
})

it('keeps the corners of a wrapped chip clear of its label', async () => {
  await mount(
    <TagGroup width={240} onRemove={vi.fn()}>
      <Chip value="research" accessibilityLabel="Research" removeLabel="Remove research">
        {'Resear\nch'}
      </Chip>
      <Chip value="custom" accessibilityLabel="Custom" borderRadius={9}>
        Custom
      </Chip>
    </TagGroup>
  )
  const style = (node: ReactTestInstance) =>
    Object.assign({}, ...[node.props.style].flat(Infinity))
  const action = control('Research')
  let surface = action.parent
  while (surface && typeof surface.type !== 'string') surface = surface.parent
  const radius = style(action).minHeight / 2
  expect(radius).toBeGreaterThanOrEqual(24)
  for (const node of [surface!, action, control('Remove research')]) {
    expect(style(node)).toMatchObject({
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      borderBottomLeftRadius: radius,
      borderBottomRightRadius: radius,
    })
  }
  expect(style(control('Custom')).borderTopLeftRadius).toBe(9)
})

it('keeps a trailing disclosure symbol inside one native chip action', async () => {
  await mount(
    <Chip accessibilityLabel="Special formats" trailingIcon={<TestSymbol />}>
      Special formats
    </Chip>
  )
  const button = control('Special formats')
  const symbol = button.findByType(TestSymbol)
  const hidden = symbol.parent
  expect(hidden?.props.importantForAccessibility).toBe('no-hide-descendants')
  expect(hidden?.props.accessible).toBe(false)
})

function TestSymbol() {
  return null
}

it('updates single selection and wraps native tags without grouping their touch targets', async () => {
  const change = vi.fn()
  await mount(
    <TagGroup type="single" testID="group" defaultValue="mint" onValueChange={change}>
      <Chip value="mint" accessibilityLabel="Mint">
        Mint
      </Chip>
      <Chip value="sage" accessibilityLabel="Sage">
        Sage
      </Chip>
      <Chip value="dill" accessibilityLabel="Dill" disabled>
        Dill
      </Chip>
    </TagGroup>
  )
  const group = tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'group'
  )
  const style = Object.assign({}, ...[group.props.style].flat(Infinity))
  expect(style).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' })
  expect(group.props.accessible).not.toBe(true)
  expect(control('Dill').props.accessibilityState.disabled).toBe(true)
  await press(control('Sage'))
  expect(change).toHaveBeenCalledWith('sage')
  expect(control('Mint').props.accessibilityState.selected).toBe(false)
  expect(control('Sage').props.accessibilityState.selected).toBe(true)
})

it('uses one compact UIKit filter and preserves a separate removable action', async () => {
  const change = vi.fn()
  await mount(
    <TagGroup onValueChange={change}>
      <Chip native value="favorites" systemImage="star.fill">
        Favorites
      </Chip>
      <Chip native value="recent" removeLabel="Clear recent" onRemove={() => {}}>
        Recent
      </Chip>
    </TagGroup>
  )
  const filter = tree.root.findByType('GlassButtonView' as never)
  expect(filter.props).toMatchObject({
    title: 'Favorites',
    filterChip: true,
    systemImage: 'star.fill',
    controlSelected: false,
  })
  await act(async () => filter.props.onActivate())
  expect(change).toHaveBeenCalledExactlyOnceWith(['favorites'])
  expect(filter.props.controlSelected).toBe(true)
  expect(control('Clear recent').props.accessibilityRole).toBe('button')
})

it('fits the decorative remove symbol to the Chip skin', async () => {
  await mount(
    <Chip removeLabel="Remove mint" onRemove={vi.fn()}>
      Mint
    </Chip>
  )
  const mark = control('Remove mint').find(
    (node) => typeof node.type === 'string' && node.props.testID === 'symbol-close'
  )
  if (isAndroid) {
    expect(mark.props.symbolName).toBeUndefined()
    expect(mark.children).toHaveLength(2)
  } else {
    expect(mark.props).toMatchObject({
      symbolName: 'xmark',
      pointSize: 14,
      fitToFrame: true,
    })
  }
})
