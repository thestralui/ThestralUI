'use client'

import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import {
  ThestralUIRoot,
  Theme,
  usePortalThemeState,
  useIsomorphicLayoutEffect,
  useEvent,
} from '@thestralui/web'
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
import { createPortal } from 'react-dom'
import { ManagedHostsContext, WebPortalContext } from './portalRoot'
import { usePortal } from './GorhomPortal'
import type { PortalItemProps } from './types'

export const GorhomPortalItem = (props: PortalItemProps) => {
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
  if (!node?.isConnected) return null
  return createPortal(
    <HostedItem payload={{ direction, theme, children }} />,
    hostName === rootHostName ? rootDestination(node) : node
  )
}

// Named hosts are layout slots. A root host, however, must escape a local
// containing block or clipping ancestor so a fixed overlay can use the page.
function rootDestination(host: HTMLElement) {
  const { ownerDocument: doc } = host
  const view = doc.defaultView
  if (!view) return host
  for (
    let parent = host.parentElement;
    parent && parent !== doc.body;
    parent = parent.parentElement
  ) {
    const style = view.getComputedStyle(parent)
    if (
      (style.transform && style.transform !== 'none') ||
      (style.filter && style.filter !== 'none') ||
      /hidden|clip/.test(style.overflow + style.overflowX + style.overflowY) ||
      /paint|layout|strict|content/.test(style.contain)
    )
      return doc.body
  }
  return host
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
    <ThestralUIRoot theme={theme.name} style={{ direction }}>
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
    </ThestralUIRoot>
  )
}
