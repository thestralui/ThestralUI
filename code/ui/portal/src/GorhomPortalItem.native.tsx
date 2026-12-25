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
  useState,
  useRef,
  type ReactNode,
} from 'react'
import { usePortal } from './GorhomPortal'
import { hasPortalRelay, PortalRelay, type PortalRelayProps } from './PortalRelay'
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
  const hosts = useContext(ManagedHostsContext)
  const managed = hosts?.owners.get(hostName)?.at(-1)?.managed
  if (!teleport && !hosts && hasPortalRelay()) {
    return (
      <RelaySource portalName={hostName} passThrough={passThrough}>
        {children}
      </RelaySource>
    )
  }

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
  const relay = hasPortalRelay()
  const fill = hostName === usePortalHostName()
  const [forwarded, setForwarded] = useState<Record<string, unknown>>({})
  const relayProps = { portalName: id, passThrough: !!passThrough, fill }
  const themedChildren = relay ? (
    <RelayDestination relay={relayProps} forward={setForwarded} />
  ) : (
    <HostedItem payload={{ messages, themeName, layers, children, direction }} />
  )
  const disconnected = !!passThrough && !relay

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
    if (disconnected) return
    const owner: NonNullable<typeof connection.current> = { id: Symbol(name), publish }
    connection.current = owner
    handlePublish('mount')
    return () => {
      // Deferred publications lose access to this item as soon as it disconnects.
      owner.publish = undefined
      connection.current = null
      handleOnUnmount(() => removePortal(name, owner.id))
    }
  }, [name, disconnected, removePortal, publish, handlePublish, handleOnUnmount])

  useIsomorphicLayoutEffect(() => {
    if (!disconnected) handlePublish('update')
  }, [
    disconnected,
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

  if (relay) {
    const decorate = !passThrough && Object.keys(forwarded).length
    const content = Children.map(children, (child) =>
      decorate && isValidElement(child) ? cloneElement(child, forwarded) : child
    )
    return <RelaySource {...relayProps}>{content}</RelaySource>
  }
  return passThrough ? children : null
}

// A linked item keeps its React parent when it moves. Preserve the button
// context only while inline, without remounting the child on either move.
function RelaySource({ children, ...props }: PortalRelayProps) {
  const nested = useContext(ButtonNestingContext)
  return (
    <PortalRelay {...props}>
      <ButtonNestingContext.Provider value={!!props.passThrough && nested}>
        {children}
      </ButtonNestingContext.Provider>
    </PortalRelay>
  )
}

// The host still owns render hooks and forwarded props. Only a lightweight
// destination is registered there, so passThrough never changes React owners.
function RelayDestination({
  relay,
  forward,
  ...props
}: {
  relay: { portalName: string; passThrough: boolean; fill: boolean }
  forward: (value: Record<string, unknown>) => void
  [key: string]: unknown
}) {
  const previous = useRef<Record<string, unknown> | null>(null)
  useIsomorphicLayoutEffect(() => {
    const keys = Object.keys(props)
    const last = previous.current
    if (
      last &&
      keys.length === Object.keys(last).length &&
      keys.every((key) => Object.is(last[key], props[key]))
    )
      return
    previous.current = props
    forward(props)
  })
  return <PortalRelay {...relay} destination />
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
