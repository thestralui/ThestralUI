'use client'

import { useDirection } from '../../../hooks/use-direction'
import { ButtonNestingContext } from '../../accessibility/NestingContext'
import { PortalThemeRoot } from '../../../styling/theme/ThestralUIRoot'
import { Theme } from '../../../styling/theme/Theme'
import { usePortalThemeState } from '../../../styling/theme/usePortalThemeState'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useRef,
  useSyncExternalStore,
} from 'react'
import { createPortal } from '../../../runtime/overlay/renderer'
import { renderPortalItem } from '../../../runtime/overlay/portal'
import { ManagedHostsContext, WebPortalContext } from './portalRoot'
import { usePortal } from './PortalRegistry'
import type { PortalItemProps, PortalPlacement } from './types'

export const PortalItem: ((props: PortalItemProps) => React.ReactNode) & {
  getPlacement?: () => PortalPlacement
} = (props) => {
  const { rootHostName } = useContext(WebPortalContext)
  const hosts = useContext(ManagedHostsContext)
  const hostName = props.hostName ?? rootHostName
  if (props.passThrough) return props.children
  if (
    hosts &&
    (hosts.owners.get(hostName)?.at(-1)?.managed ||
      props.handleOnMount ||
      props.handleOnUpdate ||
      props.handleOnUnmount)
  ) {
    return (<ManagedItem {...props} hostName={hostName} />) as React.ReactNode
  }
  return (
    <DirectItem hostName={hostName}>{props.children}</DirectItem>
  ) as React.ReactNode
}

function DirectItem({
  hostName,
  children,
}: {
  hostName: string
  children: React.ReactNode
}) {
  const direction = useDirection(undefined, null)
  const theme = usePortalThemeState()
  const { allPortalHosts, portalListeners, rootHostName } = useContext(WebPortalContext)
  const subscribe = useCallback(
    (listener: () => void) => {
      const listeners = (portalListeners[hostName] ||= new Set())
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (!listeners.size) delete portalListeners[hostName]
      }
    },
    [hostName, portalListeners]
  )
  const getHost = useCallback(
    () => allPortalHosts.get(hostName),
    [hostName, allPortalHosts]
  )
  const node = useSyncExternalStore(subscribe, getHost, () => undefined)
  return renderPortalItem(
    createPortal,
    <HostedItem payload={{ direction, theme, children }} />,
    node,
    hostName === rootHostName
  )
}

type Payload = {
  direction?: ReturnType<typeof useDirection>
  theme: ReturnType<typeof usePortalThemeState>
  children: React.ReactNode
}

// Managed hosts may delay publication, replace children or animate unmount.
// A publication token prevents delayed cleanup from removing a newer item.
function ManagedItem(props: PortalItemProps & { hostName: string }) {
  const direction = useDirection(undefined, null)
  const theme = usePortalThemeState()
  const layerKey = JSON.stringify(theme.layers.map((layer) => layer.key))
  const { children } = props
  const { addPortal, removePortal } = usePortal(props.hostName)
  const id = useId()
  const name = props.name ?? id
  const connection = useRef<{ owner: symbol; mounted: boolean } | null>(null)
  const publish = useEvent((kind: 'mount' | 'update') => {
    const current = connection.current
    if (!current) return
    const place = () => {
      if (connection.current === current) {
        addPortal(
          name,
          <HostedItem payload={{ theme, direction, children }} />,
          current.owner
        )
      }
    }
    const handle = kind === 'mount' ? props.handleOnMount : props.handleOnUpdate
    if (handle) handle(place)
    else place()
  })
  const unmount = useEvent((remove: () => void) => {
    if (props.handleOnUnmount) props.handleOnUnmount(remove)
    else remove()
  })
  useIsomorphicLayoutEffect(() => {
    const owner = Symbol(name)
    connection.current = { owner, mounted: false }
    publish('mount')
    return () => {
      connection.current = null
      unmount(() => removePortal(name, owner))
    }
  }, [name, publish, unmount, removePortal])
  useIsomorphicLayoutEffect(() => {
    const current = connection.current
    if (!current) return
    if (current.mounted) publish('update')
    current.mounted = true
  }, [children, theme.name, layerKey, direction, name, publish, removePortal])
  return null
}

function HostedItem({ payload, ...forwarded }: { payload: Payload }) {
  const { direction, theme, children } = payload
  const content = Object.keys(forwarded).length
    ? Children.map(children, (child) =>
        isValidElement(child) ? cloneElement(child, forwarded) : child
      )
    : children
  return (
    <PortalThemeRoot theme={theme.name} style={{ direction }}>
      {theme.layers.reduceRight(
        (node, layer, index) => (
          <Theme key={index} forceClassName _themeUpdate={layer}>
            {node}
          </Theme>
        ),
        (
          <ButtonNestingContext.Provider value={false}>
            {content}
          </ButtonNestingContext.Provider>
        ) as React.ReactNode
      )}
    </PortalThemeRoot>
  )
}
