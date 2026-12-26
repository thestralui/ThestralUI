import { htmlTemplates } from '../dom/htmlHosts'
import { cloneElement, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { getThemeState } from '../hooks/useThemeState'
import type { ThemeProps, ThemeState } from '../types'

const isProd = process.env.NODE_ENV === 'production'

// Multiple debug scopes share the inspector. The last scope to leave
// releases the DOM node, including on development effect replays.
let host: HTMLDivElement | undefined
let users = 0

// The inspector remains legible even when the inspected theme is missing.
const inspector = { padding: 5, marker: 'red', border: '1px solid #888', inset: '30px' }

function formatThemeTag(id: ThemeState['id']) {
  return `<Theme ${id} />\u00a0`
}

function createInspector() {
  const node = document.createElement('div')
  Object.assign(node.style, {
    height: '200px',
    overflowY: 'scroll',
    position: 'fixed',
    zIndex: '10000000',
    bottom: inspector.inset,
    left: inspector.inset,
    right: inspector.inset,
    display: 'flex',
    border: inspector.border,
    flexDirection: 'row',
    background: 'var(--background)',
  })
  return node
}

const readHost = () => host
const serverHost = () => undefined

// The host exists precisely while subscribed. Creating it on commit avoids
// retaining a detached node when a concurrent render is abandoned.
function subscribe() {
  if (isProd || process.env.NODE_ENV !== 'development' || typeof document === 'undefined')
    return () => {}
  if (users++ === 0) {
    host = createInspector()
    host.ownerDocument.body.appendChild(host)
  }
  return () => {
    if (--users === 0) {
      host?.remove()
      host = undefined
    }
  }
}

export function ThemeDebug({
  themeState,
  themeProps,
  children,
}: {
  themeState: ThemeState
  themeProps: ThemeProps
  children: any
}) {
  const node = useSyncExternalStore(subscribe, readHost, serverHost)
  if (
    !node ||
    ('disable-child-theme' in themeProps && themeProps['disable-child-theme'])
  ) {
    return children
  }

  const parentState = themeState.parentId ? getThemeState(themeState.parentId) : null

  return (
    <>
      {createPortal(
        cloneElement(
          htmlTemplates.code,
          {
            style: {
              whiteSpace: 'pre',
              maxWidth: 250,
              overflow: 'auto',
              padding: inspector.padding,
            },
          },
          formatThemeTag(themeState.id),
          JSON.stringify(
            {
              name: themeState.name,
              'color-1': themeState.theme['color-1']?.val,
              parentId: themeState.parentId,
              isNew: themeState.isNew,
              themeProps: {
                name: themeProps.name,
              },
              parentState: {
                name: parentState?.name,
                isNew: parentState?.isNew,
              },
            },
            null,
            2
          )
        ),
        node
      )}

      {cloneElement(
        htmlTemplates.div,
        { style: { color: inspector.marker } },
        themeState.id
      )}

      {children}
    </>
  )
}

ThemeDebug['displayName'] = 'ThemeDebug'
