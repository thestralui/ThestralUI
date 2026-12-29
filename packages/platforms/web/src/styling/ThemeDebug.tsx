import {
  cloneElement,
  useSyncExternalStore,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { perDocument } from './browserStyles'

const isProd = process.env.NODE_ENV === 'production'

// Multiple debug scopes share the inspector. The last scope to leave
// releases the DOM node, including on development effect replays.
const inspectorState = perDocument(() => ({
  host: undefined as HTMLDivElement | undefined,
  users: 0,
}))

// The inspector remains legible even when the inspected theme is missing.
const inspector = { padding: 5, marker: 'red', border: '1px solid #888', inset: '30px' }

function formatThemeTag(id: string) {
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

const readHost = () => inspectorState().host
const serverHost = () => undefined

// The host exists precisely while subscribed. Creating it on commit avoids
// retaining a detached node when a concurrent render is abandoned.
function subscribe() {
  if (isProd || process.env.NODE_ENV !== 'development' || typeof document === 'undefined')
    return () => {}
  const state = inspectorState()
  if (state.users++ === 0) {
    const host = (state.host = createInspector())
    host.ownerDocument.body.appendChild(host)
  }
  return () => {
    if (--state.users === 0) {
      state.host?.remove()
      state.host = undefined
    }
  }
}

export function ThemeDebug({
  id,
  disabled,
  snapshot,
  templates,
  children,
}: {
  id: string
  disabled?: boolean
  snapshot: object
  templates: Record<'code' | 'div', ReactElement<{ style?: CSSProperties }>>
  children: ReactNode
}) {
  const node = useSyncExternalStore(subscribe, readHost, serverHost)
  if (isProd || !node || disabled) return children
  return (
    <>
      {createPortal(
        cloneElement(
          templates.code,
          {
            style: {
              whiteSpace: 'pre',
              maxWidth: 250,
              overflow: 'auto',
              padding: inspector.padding,
            },
          },
          formatThemeTag(id),
          JSON.stringify(snapshot, null, 2)
        ),
        node
      )}
      {cloneElement(templates.div, { style: { color: inspector.marker } }, id)}
      {children}
    </>
  )
}
