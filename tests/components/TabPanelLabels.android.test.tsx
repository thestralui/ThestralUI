import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
afterEach(cleanup)

function scene(id?: string, mirror = false) {
  return (
    <ThestralUIProvider config={config}>
      <Tabs defaultValue="messages">
        <Tabs.List>
          <Tabs.Tab value="messages" testID="tab" {...(id && { id })}>
            Messages
          </Tabs.Tab>
        </Tabs.List>
        {mirror && (
          <Tabs.List>
            <Tabs.Tab value="messages" testID="mirror">
              Inbox
            </Tabs.Tab>
          </Tabs.List>
        )}
        <Tabs.Content value="messages" testID="panel">
          Messages panel
        </Tabs.Content>
      </Tabs>
    </ThestralUIProvider>
  )
}

function ids(page: ReturnType<typeof render>) {
  const hostID = (key: string) => {
    const props = page.getByTestId(key).props
    return props.id ?? props.nativeID
  }
  const panel = page.getByTestId('panel').props
  const labels = panel['aria-labelledby'] ?? panel.accessibilityLabelledBy
  return {
    tab: hostID('tab'),
    mirror: page.queryByTestId('mirror') ? hostID('mirror') : undefined,
    label: Array.isArray(labels) ? labels[0] : labels,
  }
}

test('Android mirrored lists give a panel one unambiguous native label target', () => {
  const page = render(scene(undefined, true))
  const { tab, mirror, label } = ids(page)
  expect(tab).toBeTruthy()
  expect(mirror).toBeTruthy()
  expect([tab, mirror].filter((id) => id === label)).toHaveLength(1)
  expect(mirror).not.toBe(tab)
  page.rerender(scene())
  expect(ids(page).label).toBe(ids(page).tab)
})

test('Android panel follows an explicit trigger ID when it changes or resets', () => {
  const page = render(scene('first'))
  expect(ids(page)).toMatchObject({ tab: 'first', label: 'first' })
  page.rerender(scene('second'))
  expect(ids(page)).toMatchObject({ tab: 'second', label: 'second' })
  page.rerender(scene())
  const { tab, label } = ids(page)
  expect(tab).toBeTruthy()
  expect(label).toBe(tab)
})
