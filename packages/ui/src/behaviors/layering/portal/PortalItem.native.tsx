// MIT License Copyright (c) 2020 Mo Gorhom
import { DirectionProvider, useDirection } from '../../../hooks/use-direction'
import { ButtonNestingContext } from '../../accessibility/NestingContext'

import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { MessageProvider, useMessages } from '../../messages/MessageProvider'
import { useEvent } from '../../../runtime/event'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Theme } from '../../../styling/theme/Theme'
import { usePortalThemeState } from '../../../styling/theme/usePortalThemeState'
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
import { usePortal } from './PortalRegistry'
import {
  PortalRelay,
  type PortalRelayProps,
  portalBinding,
} from '../../../runtime/overlay/provider'
import {
  ManagedHostsContext,
  PortalRendererContext,
  usePortalHostName,
} from './portalRoot'
import type { PortalItemProps, PortalPlacement } from './types'

function getPlacement(): PortalPlacement {
  if (portalBinding?.enabled && portalBinding.preservesContext) {
    return portalBinding.ready ? 'linked' : 'replay'
  }
  return portalBinding?.hasRelay ? 'relay' : 'replay'
}

export const PortalItem: typeof NativePortalItem & {
  getPlacement: typeof getPlacement
} = withStaticProperties(NativePortalItem, { getPlacement })

function NativePortalItem(props: PortalItemProps) {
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
  const teleport = useContext(PortalRendererContext) ?? !!portalBinding?.preservesContext
  const hosts = useContext(ManagedHostsContext)
  const managed = hosts?.owners.get(hostName)?.at(-1)?.managed
  if (!teleport && !hosts && portalBinding?.hasRelay) {
    return (
      <RelaySource portalName={hostName} passThrough={passThrough}>
        {children}
      </RelaySource>
    )
  }

  // Direct placement preserves context. Lifecycle callbacks still need managed publication.
  if (
    teleport &&
    portalBinding &&
    !managed &&
    !_providedHandleOnMount &&
    !_providedHandleOnUpdate &&
    !_providedHandleOnUnmount
  ) {
    if (passThrough) {
      return children
    }
    return (
      <portalBinding.Portal hostName={hostName}>
        <ButtonNestingContext.Provider value={false}>
          {children}
        </ButtonNestingContext.Provider>
      </portalBinding.Portal>
    )
  }

  return (
    <ManagedItem
      name={_providedName}
      hostName={hostName}
      handleOnMount={_providedHandleOnMount}
      handleOnUnmount={_providedHandleOnUnmount}
      handleOnUpdate={_providedHandleOnUpdate}
      passThrough={passThrough}
    >
      {children}
    </ManagedItem>
  )
}

const ManagedItem = (props: PortalItemProps) => {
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
  const relay = portalBinding?.hasRelay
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
