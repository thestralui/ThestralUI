import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { selectOnDrawnMenu } from './actionMenuFallbackFixture'
import { loadSameStyle, pressControl } from './glassNativeFixture'

test(
  'same-style · Android draws a selection menu that dispatches its chosen value',
  selectOnDrawnMenu
)

test.each([
  ['light', '#96544e', '#a32d25'],
  ['dark', '#d48d88', '#ffaaa4'],
] as const)(
  'same-style · Android uses opaque, distinct disabled destructive ink in %s',
  async (theme, muted, active) => {
    const remove = vi.fn()
    const { tree, find, style } = await loadSameStyle({}, theme, 'regular', async () => {
      const { PortalProvider } = await import('@thestralui/portal')
      const { GlassButton } = await import('@thestralui/glass/same-style')
      return (
        <PortalProvider shouldAddRootHost>
          <GlassButton
            title="Options"
            testID="options"
            menu={[
              {
                id: 'remove',
                title: 'إزالة',
                destructive: true,
                disabled: true,
                onPress: remove,
              },
              { id: 'delete', title: 'Delete', destructive: true, onPress: remove },
            ]}
          />
        </PortalProvider>
      )
    })
    try {
      const host = (id: string) => find('View').find((node) => node.props.testID === id)!
      const label = (name: string) =>
        style(find('Text').find((node) => node.props.children === name)!)
      await pressControl(host('options'))
      expect(label('إزالة')).toMatchObject({ color: muted, opacity: 1 })
      expect(label('Delete')).toMatchObject({ color: active, opacity: 1 })
      expect(
        host('remove').props.accessibilityState?.disabled ??
          host('remove').props['aria-disabled']
      ).toBe(true)
      expect(remove).not.toHaveBeenCalled()
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('same-style · Android hands a committed menu choice to the next sheet before invoking the row', async () => {
  const prepareMenuReturn = vi.fn(async (_id: string) => {})
  vi.stubGlobal('expo', {
    modules: { ThestralMaterialControls: {}, ThestralMaterial: { prepareMenuReturn } },
  })
  const open = vi.fn()
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <GlassButton
          testID="save"
          title="Save"
          menu={[
            {
              type: 'submenu',
              id: 'nearby',
              title: 'Nearby',
              items: [{ id: 'open', title: 'Venue', onPress: open }],
            },
          ]}
        />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((n) => n.props.testID === id)!
    await pressControl(host('save'))
    const dismiss = tree.root
      .findAll((n) => typeof n.props.onAccessibilityEscape === 'function')
      .at(-1)!
    await act(async () => dismiss.props.onAccessibilityEscape())
    expect(prepareMenuReturn).not.toHaveBeenCalled()
    await pressControl(host('save'))
    await pressControl(host('nearby'))
    expect(prepareMenuReturn).not.toHaveBeenCalled()
    await pressControl(host('open'))
    expect(prepareMenuReturn).toHaveBeenCalledExactlyOnceWith('save')
    expect(prepareMenuReturn).toHaveBeenCalledBefore(open)
  } finally {
    await act(async () => tree.unmount())
    vi.unstubAllGlobals()
  }
})
