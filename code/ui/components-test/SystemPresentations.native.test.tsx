import { createRef, useImperativeHandle, type Ref } from 'react'
import { act, create } from 'react-test-renderer'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from '@thestralui/glass/action'
import { expect, test, vi } from 'vitest'

function Consumer({ handle }: { handle: Ref<PresentationActions> }) {
  const actions = useActionPresentation()
  useImperativeHandle(handle, () => actions, [actions])
  return null
}

test('the drawn native dialog returns selection when the UIKit module is unavailable', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const handle = createRef<PresentationActions>()
  let tree!: ReturnType<typeof create>
  vi.stubGlobal('expo', { modules: { ThestralGlass: { glassButtonsAvailable: false } } })
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <ActionPresentationProvider>
              <Consumer handle={handle} />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    let result!: ReturnType<PresentationActions['actionSheet']>
    await act(async () => {
      result = handle.current!.actionSheet({
        title: 'Contact',
        actions: [
          { id: 'mail', title: 'Email' },
          { id: 'leave', title: 'Cancel', role: 'cancel' },
        ],
      })
    })
    const email = tree.root
      .findAllByProps({ testID: 'mail' })
      .find((node) => typeof node.props.onPress === 'function')
    expect(email).toBeDefined()
    await act(async () => email!.props.onPress())
    await expect(result).resolves.toEqual({ action: 'mail', values: {} })
  } finally {
    if (tree) await act(async () => tree.unmount())
    vi.unstubAllGlobals()
  }
})
