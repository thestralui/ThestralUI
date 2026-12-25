import { DirectionProvider, useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
// from https://github.com/gorhom/react-native-portal
// MIT License Copyright (c) 2020 Mo Gorhom

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { MessageProvider, useEvent, useMessages } from '@thestralui/core'
import { getPortal, NativePortal } from '@thestralui/native'
import { Theme, usePortalThemeState } from '@thestralui/web'
import {
  Children,
  cloneElement,
  isValidElement,
  useContext,
  useId,
  useRef,
  type ReactNode,
} from 'react'
import { usePortal } from './GorhomPortal'
import {
  ManagedHostsContext,
  PortalRendererContext,
  usePortalHostName,
} from './portalRoot'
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
  const teleport =
    useContext(PortalRendererContext) ?? getPortal().state.type === 'teleport'
  const managed = useContext(ManagedHostsContext)?.owners.get(hostName)?.at(-1)?.managed

  // use teleport if available - it preserves context so we can skip the Gorhom system
  if (
    teleport &&
    !managed &&
    !_providedHandleOnMount &&
    !_providedHandleOnUpdate &&
    !_providedHandleOnUnmount
  ) {
    if (passThrough) {
      return children
    }
    return (
      <NativePortal hostName={hostName}>
        <ButtonNestingContext.Provider value={false}>
          {children}
        </ButtonNestingContext.Provider>
      </NativePortal>
    )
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
  const name = _providedName ? `${_providedName}:${id}` : id

  const { name: themeName, layers } = usePortalThemeState()
  const layerKey = JSON.stringify(layers.map((layer) => layer.key))
  const messages = useMessages()
  const direction = useDirection()
  const themedChildren = (
    <HostedItem payload={{ messages, themeName, layers, children, direction }} />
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

  useIsomorphicLayoutEffect(() => {
    if (!passThrough) handlePublish('update')
  }, [
    children,
    themeName,
    layerKey,
    messages,
    direction,
    passThrough,
    name,
    addUpdatePortal,
    handlePublish,
  ])

  return passThrough ? children : null
}

// The host clones its registered node with forwardProps. Apply those props
// to the caller's elements before restoring local theme and message scopes.
function HostedItem({
  payload,
  ...forwarded
}: {
  payload: {
    direction: ReturnType<typeof useDirection>
    messages: ReturnType<typeof useMessages>
    themeName: string
    layers: ReturnType<typeof usePortalThemeState>['layers']
    children: ReactNode
  }
}) {
  const { messages, themeName, layers, children, direction } = payload
  const content = Object.keys(forwarded).length
    ? Children.map(children, (child) =>
        isValidElement(child) ? cloneElement(child, forwarded) : child
      )
    : children
  return (
    <DirectionProvider dir={direction}>
      <MessageProvider messages={messages}>
        <Theme name={themeName}>
          {layers.reduceRight<ReactNode>(
            (node, layer, index) => (
              <Theme key={index} _themeUpdate={layer}>
                {node}
              </Theme>
            ),
            <ButtonNestingContext.Provider value={false}>
              {content}
            </ButtonNestingContext.Provider>
          )}
        </Theme>
      </MessageProvider>
    </DirectionProvider>
  )
}
