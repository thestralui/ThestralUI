// from https://github.com/gorhom/react-native-portal
// MIT License Copyright (c) 2020 Mo Gorhom

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { MessageProvider, useEvent, useMessages } from '@thestralui/core'
import { getPortal, NativePortal } from '@thestralui/native'
import { Theme, useThemeName } from '@thestralui/web'
import { useEffect, useId, useRef } from 'react'
import { usePortal } from './GorhomPortal'
import { usePortalHostName } from './portalRoot'
import type { PortalItemProps } from './types'

export const GorhomPortalItem = (props: PortalItemProps) => {
  const {
    name: _providedName,
    hostName: requestedHost,
    handleOnMount: _providedHandleOnMount,
    handleOnUnmount: _providedHandleOnUnmount,
    handleOnUpdate: _providedHandleOnUpdate,
    children,
    passThrough,
  } = props

  const hostName = usePortalHostName(requestedHost)
  const portalState = getPortal().state

  // use teleport if available - it preserves context so we can skip the Gorhom system
  if (portalState.type === 'teleport') {
    if (passThrough) {
      return children
    }
    return <NativePortal hostName={hostName}>{children}</NativePortal>
  }

  // fall back to Gorhom portal system
  return (
    <GorhomPortalItemFallback
      name={_providedName}
      hostName={hostName}
      handleOnMount={_providedHandleOnMount}
      handleOnUnmount={_providedHandleOnUnmount}
      handleOnUpdate={_providedHandleOnUpdate}
      passThrough={passThrough}
    >
      {children}
    </GorhomPortalItemFallback>
  )
}

// original Gorhom implementation as fallback
const GorhomPortalItemFallback = (props: PortalItemProps) => {
  const {
    name: _providedName,
    hostName,
    handleOnMount: _providedHandleOnMount,
    handleOnUnmount: _providedHandleOnUnmount,
    handleOnUpdate: _providedHandleOnUpdate,
    children,
    passThrough,
  } = props

  const { addPortal: addUpdatePortal, removePortal } = usePortal(hostName)
  const id = useId()
  const name = _providedName || id

  // the gorhom host renders registered children in a separate flush, outside
  // this subtree's theme context — so carry the theme as data: capture the
  // resolved name here (reliable: this item renders at its definition site)
  // and re-establish it with an absolute <Theme name> on the other side. that
  // resolves themes[name] without needing the parent state, which the host
  // flush can't see. mirrors the web Portal's repropagation (Portal.tsx).
  const themeName = useThemeName()
  const messages = useMessages()
  const themedChildren = passThrough ? (
    children
  ) : (
    <MessageProvider messages={messages}>
      <Theme name={themeName}>{children}</Theme>
    </MessageProvider>
  )

  const connection = useRef<{ id: symbol; publish?: (id: symbol) => void } | null>(null)
  const publish = useEvent((id: symbol) => addUpdatePortal(name, themedChildren, id))
  const handlePublish = useEvent((phase: 'mount' | 'update') => {
    const owner = connection.current
    if (!owner) return
    const place = () => owner.publish?.(owner.id)
    const handle = phase === 'mount' ? _providedHandleOnMount : _providedHandleOnUpdate
    if (handle) handle(place)
    else place()
  })
  const handleOnUnmount = useEvent((remove: () => void) => {
    if (_providedHandleOnUnmount) _providedHandleOnUnmount(remove)
    else remove()
  })

  useIsomorphicLayoutEffect(() => {
    if (passThrough) return
    const owner: NonNullable<typeof connection.current> = { id: Symbol(name), publish }
    connection.current = owner
    handlePublish('mount')
    return () => {
      // Deferred publications lose access to this item as soon as it disconnects.
      owner.publish = undefined
      connection.current = null
      handleOnUnmount(() => removePortal(name, owner.id))
    }
  }, [name, passThrough, removePortal, publish, handlePublish, handleOnUnmount])

  useEffect(() => {
    if (!passThrough) handlePublish('update')
  }, [children, themeName, messages, passThrough, name, addUpdatePortal, handlePublish])

  return passThrough ? children : null
}
