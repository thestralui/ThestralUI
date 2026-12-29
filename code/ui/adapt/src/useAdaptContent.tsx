import { View, type ThestralUIElement } from '@thestralui/core'
import { PortalHost, PortalItem } from '@thestralui/portal'
import React from 'react'
import { createRelocator } from './relocate'

const contents = { display: 'contents' } as const

const relocate = createRelocator(
  (node): node is HTMLElement => node instanceof HTMLElement
)

// Keep the React portal at its source, inside the original providers.
// Only the stable host moves between the inline and adapted locations.
export function useAdaptContent(
  children: React.ReactNode,
  name: string | undefined,
  active: boolean
) {
  const origin = React.useRef<ThestralUIElement>(null)
  const attach = React.useCallback((node: ThestralUIElement | null) => {
    return relocate(origin.current, node)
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
