import { fireEvent, render } from '@testing-library/react-native'
import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

test('Material breadcrumb overflow has a named 48 dp target and dispatches the chosen ancestor', () => {
  const onPress = vi.fn()
  const app = render(
    <ThestralUIProvider config={createThestralUI(getDefaultThestralUIConfig('native'))}>
      <Breadcrumbs
        maxItems={3}
        overflowLabel="More ancestors"
        items={[
          { label: 'Home', href: '/home' },
          { label: 'Archive' },
          { label: 'Library', accessibilityLabel: 'Shared library', onPress },
          { label: 'Examples' },
        ]}
      />
    </ThestralUIProvider>
  )
  const link = app.UNSAFE_root.find(
    (node) => typeof node.type === 'string' && node.children.includes('Home')
  )
  expect(Object.assign({}, ...[link.props.style].flat(Infinity))).toMatchObject({
    minHeight: 48,
    paddingTop: 14,
    paddingBottom: 14,
  })
  const trigger = app.UNSAFE_root.findByType('MaterialActionView' as never)
  expect(trigger.props).toMatchObject({
    accessible: false,
    configuration: {
      label: 'More ancestors',
      systemImage: 'ellipsis',
      buttonVariant: 'plain',
    },
    style: { width: 48, height: 48 },
  })
  const items = JSON.parse(trigger.props.menuItems)
  expect(items).toMatchObject([
    { type: 'action', title: 'Archive', disabled: true },
    {
      type: 'action',
      title: 'Library',
      accessibilityLabel: 'Shared library',
      disabled: false,
    },
  ])
  fireEvent(trigger, 'menuAction', { nativeEvent: { id: items[0].id } })
  expect(onPress).not.toHaveBeenCalled()
  fireEvent(trigger, 'menuAction', { nativeEvent: { id: items[1].id } })
  expect(onPress).toHaveBeenCalledOnce()
})
