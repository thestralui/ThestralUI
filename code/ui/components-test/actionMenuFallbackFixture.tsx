import { act } from 'react-test-renderer'
import { expect, vi } from 'vitest'
import { loadSameStyle, pressControl } from './glassNativeFixture'

export async function selectOnDrawnMenu() {
  const change = vi.fn()
  const { tree, find, style } = await loadSameStyle(
    { BlurView: 'BlurView' },
    'light',
    'regular',
    async () => {
      const { PortalProvider } = await import('@thestralui/portal')
      const { PopUpButton } = await import('@thestralui/glass/same-style')
      return (
        <PortalProvider shouldAddRootHost>
          <PopUpButton
            testID="list"
            value="one"
            options={[
              { value: 'one', title: 'One' },
              { value: 'two', title: 'Two' },
            ]}
            onValueChange={change}
          />
        </PortalProvider>
      )
    }
  )
  try {
    const trigger = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'list'
    )[0]
    await pressControl(trigger)
    const menu = find('ScrollView').find((node) => node.props.role === 'menu')
    expect(menu).toBeDefined()
    expect(style(menu!)).toMatchObject({ flexGrow: 0, flexShrink: 1 })
    const row = find('View').find((node) => node.props.testID === 'two')!
    expect(row).toBeDefined()
    await pressControl(row)
    expect(change).toHaveBeenCalledWith('two')
    expect(find('View').some((node) => node.props.testID === 'two')).toBe(false)
  } finally {
    await act(async () => tree.unmount())
  }
}
