import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  SystemCard,
  SystemControlFrame,
  SystemDisclosure,
  SystemEmpty,
  SystemLabel,
  SystemListItem,
  SystemProgress,
  SystemSeparator,
  SystemShape,
  SystemTabs,
  SystemTextPlaceholder,
  ThestralUIProvider,
} from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('core system controls preserve a nested checklist and forward native actions', async () => {
  const select = vi.fn()
  const expand = vi.fn()
  const pack = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="dark">
        <SystemCard variant="outlined" testID="card">
          <SystemControlFrame testID="frame" style={{ padding: 16 }}>
            <SystemTabs
              testID="tabs"
              label="Show items"
              value="all"
              options={[
                { value: 'all', label: 'All' },
                { value: 'remaining', label: 'Remaining' },
                { value: 'archived', label: 'Archived', disabled: true },
              ]}
              onValueChange={select}
            />
            <SystemDisclosure
              component="Collapsible"
              testID="heading"
              label="Packing list"
              expanded
              onPress={expand}
            />
            <SystemProgress testID="progress" label="Packed items" value={0.5} />
            <SystemSeparator testID="line" />
            <SystemListItem testID="item" title="Charger" onPress={pack} />
          </SystemControlFrame>
        </SystemCard>
      </ThestralUIProvider>
    )
  })
  try {
    const card = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'card'
    )
    const frame = card.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'frame'
    )
    expect(frame.props.style).toMatchObject({ padding: 16 })
    const host = (id: string) =>
      frame.find(
        (n) =>
          typeof n.type === 'string' &&
          (n.props.testID === id || n.props.configuration?.testID === id)
      )
    expect(host('progress').props.configuration).toMatchObject({
      dark: true,
      value: 0.5,
      indeterminate: false,
    })
    expect(host('line').props.accessible).toBe(false)
    expect(host('heading').props.configuration.expanded).toBe(true)
    expect(host('item').props.configuration.title).toBe('Charger')
    await act(async () => {
      host('tabs').props.onInputChange({ nativeEvent: { value: 'archived' } })
      host('tabs').props.onInputChange({ nativeEvent: { value: 'remaining' } })
      host('heading').props.onActivate()
      host('item').props.onActivate()
    })
    expect(select).toHaveBeenCalledExactlyOnceWith('remaining')
    expect(expand).toHaveBeenCalledOnce()
    expect(pack).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('core system hosts forward label, shape, placeholder and empty state configuration', async () => {
  const ios = process.env.TEST_NATIVE_PLATFORM !== 'android'
  const retry = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="dark">
        <SystemLabel text="Packing list" typography="bodyLarge" heading />
        <SystemShape configuration={{ circle: true, dark: true }} />
        {ios && (
          <>
            <SystemTextPlaceholder
              configuration={{ label: 'Loading items', dark: true }}
            />
            <SystemEmpty
              configuration={{ title: 'No items to pack', actions: [{ title: 'Retry' }] }}
              onActivate={({ nativeEvent }) => retry(nativeEvent.index)}
            />
          </>
        )}
      </ThestralUIProvider>
    )
  })
  try {
    const host = (name: string) => tree.root.findByType(name as never).props
    expect(
      host(ios ? 'SystemLabelView' : 'MaterialLabelView').configuration
    ).toMatchObject({
      text: 'Packing list',
      typography: 'bodyLarge',
      dark: true,
      heading: true,
    })
    expect(host(ios ? 'SystemShapeView' : 'MaterialShapeView').configuration).toEqual({
      circle: true,
      dark: true,
    })
    if (ios) {
      expect(host('SystemTextPlaceholderView').configuration).toEqual({
        label: 'Loading items',
        dark: true,
      })
      const empty = host('SystemEmptyView')
      expect(empty.configuration).toEqual({
        title: 'No items to pack',
        actions: [{ title: 'Retry' }],
      })
      empty.onActivate({ nativeEvent: { index: 0 } })
      expect(retry).toHaveBeenCalledExactlyOnceWith(0)
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

import { ControlInput } from 'thestralui/styling'
test('a standalone iOS radio identifies its actionable cell instead of the list wrapper', async () => {
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <ControlInput
          component="RadioGroup"
          value={false}
          testID="coffee"
          label="Coffee"
        />
      </ThestralUIProvider>
    )
  })
  try {
    const { props } = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.configuration?.kind
    )
    if (process.env.TEST_NATIVE_PLATFORM === 'android') {
      expect(props.configuration.testID).toBe('coffee')
    } else {
      expect(props.testID).toBeUndefined()
      expect(props.configuration.testID).toBeUndefined()
      expect(props.configuration.options[0].testID).toBe('coffee')
    }
  } finally {
    await act(async () => tree.unmount())
  }
})
