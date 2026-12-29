import { View } from '../../../styling/View'
import { type ThestralUIElement } from '../../../styling/types/types'
import { PortalHost } from '../portal/PortalRegistry'
import { PortalItem } from '../portal/PortalItem'
import { getCurrentDocument } from '../../../runtime/overlay/document'
import React from 'react'
import { relocate } from '../../../runtime/overlay/relocate'

const contents = { display: 'contents' } as const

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
  if (!name || !getCurrentDocument())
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
