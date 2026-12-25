import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  SystemCard,
  SystemControlFrame,
  SystemDisclosure,
  SystemListItem,
  SystemProgress,
  SystemSeparator,
  SystemTabs,
  ThestralUIProvider,
} from '@thestralui/core'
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
