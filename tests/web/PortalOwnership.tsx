import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import {
  Portal,
  PortalHost,
  PortalItem,
  PortalProvider,
  usePortal,
} from '@thestralui/portal'
import { ThemeUpdate } from '@thestralui/web/theme-update'
import { useLayoutEffect } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const calls: string[] = []
export type Mode = 'portal' | 'frame' | 'dialog' | 'hidden' | 'items' | 'clipped'

function Publisher() {
  const portal = usePortal('toolbar')
  useLayoutEffect(() => {
    portal.addPortal('notice', <span id="notice">Notice</span>)
    return () => portal.removePortal('notice')
  }, [portal])
  return null
}

function Item({ label }: { label: string }) {
  return (
    <PortalItem
      hostName="toolbar"
      handleOnMount={(mount) => {
        calls.push('mount')
        mount()
      }}
      handleOnUpdate={(update) => {
        calls.push('update')
        update()
      }}
      handleOnUnmount={(unmount) => {
        calls.push('unmount')
        unmount()
      }}
    >
      <button type="button" id="item">
        {label}
      </button>
    </PortalItem>
  )
}

export function render(mode: Mode, label = 'First') {
  const portal = (
    <Portal open accessibilityElementsHidden={mode === 'hidden'}>
      <button
        type="button"
        id="action"
        style={{ position: 'absolute', insetInlineStart: 0, bottom: 0 }}
      >
        Action
      </button>
    </Portal>
  )
  let content = portal
  if (mode === 'frame') {
    const frame = document.body.appendChild(document.createElement('iframe'))
    content = createPortal(portal, frame.contentDocument!.body)
  }
  if (mode === 'dialog') {
    const dialog = document.body.appendChild(document.createElement('dialog'))
    dialog.showModal()
    content = createPortal(portal, dialog)
  }
  if (mode === 'items') {
    content = (
      <PortalProvider>
        <PortalHost
          name="toolbar"
          render={(children) => <div id="rendered">{children}</div>}
          forwardProps={{ 'data-host': 'toolbar' }}
        />
        <Publisher />
        {label && <Item label={label} />}
      </PortalProvider>
    )
  }
  if (mode === 'clipped') {
    content = (
      <div
        id="clip"
        style={{ transform: 'translateZ(0)', height: 30, width: 80, overflow: 'hidden' }}
      >
        <PortalProvider>
          <ThemeUpdate {...{ background: 'rgb(12, 86, 142)' }}>
            <PortalItem>
              <View
                id="panel"
                position="fixed"
                top={80}
                left={80}
                width={150}
                height={80}
                backgroundColor="background"
              >
                Panel
              </View>
            </PortalItem>
          </ThemeUpdate>
        </PortalProvider>
      </div>
    )
  }
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {content}
      </ThestralUIProvider>
    )
  )
}

export function host() {
  let node = document.getElementById('action')!.parentElement!
  while (node.parentElement && getComputedStyle(node).position !== 'fixed')
    node = node.parentElement
  return node
}
