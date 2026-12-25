import { View, type ThestralUIElement } from '@thestralui/core'
import { PortalHost, PortalItem } from '@thestralui/portal'
import React from 'react'

const contents = { display: 'contents' } as const

function moveHost(host: HTMLElement, target: HTMLElement) {
  const active = host.ownerDocument.activeElement
  const restore = active instanceof HTMLElement && host.contains(active)
  if (
    'moveBefore' in target &&
    typeof target.moveBefore === 'function' &&
    host.isConnected &&
    target.isConnected
  ) {
    target.moveBefore(host, null)
  } else {
    target.appendChild(host)
    if (restore) active.focus({ preventScroll: true })
  }
}

// Keep the React portal at its source, inside the original providers.
// Only the stable host moves between the inline and adapted locations.
export function useAdaptContent(
  children: React.ReactNode,
  name: string | undefined,
  active: boolean
) {
  const origin = React.useRef<ThestralUIElement>(null)
  const attach = React.useCallback((node: ThestralUIElement | null) => {
    const source = origin.current
    if (!(source instanceof HTMLElement) || !(node instanceof HTMLElement)) return
    const host = source.firstElementChild
    if (!(host instanceof HTMLElement)) return
    moveHost(host, node)
    return () => moveHost(host, source)
  }, [])
  const destination = React.useMemo(
    () => <View ref={attach} style={contents} />,
    [attach]
  )
  if (!name || typeof document === 'undefined')
    return { inline: active ? null : children, destination: children }
  return {
    inline: (
      <>
        <View ref={origin} style={contents}>
          <PortalHost name={name} />
        </View>
        <PortalItem hostName={name}>{children}</PortalItem>
      </>
    ),
    destination,
  }
}
