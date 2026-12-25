import { View, useIsomorphicLayoutEffect } from '@thestralui/core'
import { hasPortalRelay, PortalRelay } from './PortalRelay'
// from https://github.com/gorhom/react-native-portal
// MIT License Copyright (c) 2020 Mo Gorhom
// fixing SSR issue

import { getPortal, NativePortalHost, NativePortalProvider } from '@thestralui/native'
import { StackZIndexRoot } from '@thestralui/z-index-stack'
import type { ReactNode } from 'react'
import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import {
  PortalRendererContext,
  ManagedHostsContext,
  PortalRootContext,
  usePortalHostName,
  WebPortalContext,
} from './portalRoot'

interface PortalType {
  name: string
  node: ReactNode
  owner?: symbol
}

enum ACTIONS {
  REGISTER_HOST,
  DEREGISTER_HOST,
  ADD_UPDATE_PORTAL,
  REMOVE_PORTAL,
}

const INITIAL_STATE = {}

export { ACTIONS, INITIAL_STATE }

export interface AddUpdatePortalAction {
  type: ACTIONS
  hostName: string
  portalName: string
  node: ReactNode
  owner?: symbol
}

export interface RemovePortalAction {
  type: ACTIONS
  hostName: string
  portalName: string
  owner?: symbol
}

export interface RegisterHostAction {
  type: ACTIONS
  hostName: string
}

export interface UnregisterHostAction {
  type: ACTIONS
  hostName: string
}

export type ActionTypes =
  | AddUpdatePortalAction
  | RemovePortalAction
  | RegisterHostAction
  | UnregisterHostAction

function reducer(state: Record<string, PortalType[]>, action: ActionTypes) {
  const { hostName, type } = action
  const host = Object.hasOwn(state, hostName) ? state[hostName] : undefined
  const next = { ...state }

  if (type === ACTIONS.REGISTER_HOST) {
    if (!host) next[hostName] = []
  } else if (type === ACTIONS.DEREGISTER_HOST) {
    delete next[hostName]
  } else {
    const { portalName, node, owner } = action as AddUpdatePortalAction
    const index = host?.findIndex((item) => item.name === portalName) ?? -1
    if (type === ACTIONS.ADD_UPDATE_PORTAL) {
      const entries = host?.slice() ?? []
      entries[index < 0 ? entries.length : index] = { name: portalName, node, owner }
      next[hostName] = entries
    } else if (type === ACTIONS.REMOVE_PORTAL) {
      if (!host || index < 0 || (owner && host[index].owner !== owner)) {
        if (process.env.NODE_ENV === 'development' && !host) {
          console.info(
            `Failed to remove portal '${portalName}', '${hostName}' was not registered!`
          )
        }
        return state
      }
      if (host.length === 1) delete next[hostName]
      else {
        const entries = host.slice()
        entries.splice(index, 1)
        next[hostName] = entries
      }
    } else {
      return state
    }
  }
  return next
}

type PortalState = Record<string, PortalType[]>
type PortalUpdate = (state: PortalState) => PortalState

const PortalStateContext = createContext<PortalState | null>(null)
const PortalDispatchContext = createContext<React.Dispatch<PortalUpdate> | null>(null)

const usePortalState = (hostName: string) => {
  const state = useContext(PortalStateContext)

  if (state === null) {
    throw new Error(
      "'PortalStateContext' cannot be null, please add 'PortalProvider' to the root component."
    )
  }

  return state[hostName] || []
}

export const usePortal = (name = 'root') => {
  const hostName = usePortalHostName(name)
  const dispatch = useContext(PortalDispatchContext)

  if (dispatch === null) {
    throw new Error(
      "'PortalDispatchContext' cannot be null, please add 'PortalProvider' to the root component."
    )
  }

  return useMemo(() => {
    const publish = (action: ActionTypes) => dispatch((state) => reducer(state, action))
    const addUpdatePortal = (name: string, node: ReactNode, owner?: symbol) =>
      publish({
        type: ACTIONS.ADD_UPDATE_PORTAL,
        hostName,
        portalName: name,
        node,
        owner,
      })
    return {
      registerHost: () => publish({ type: ACTIONS.REGISTER_HOST, hostName }),
      deregisterHost: () => publish({ type: ACTIONS.DEREGISTER_HOST, hostName }),
      addPortal: addUpdatePortal,
      updatePortal: addUpdatePortal,
      removePortal: (name: string, owner?: symbol) =>
        publish({ type: ACTIONS.REMOVE_PORTAL, hostName, portalName: name, owner }),
    }
  }, [dispatch, hostName])
}

export interface PortalProviderProps {
  /**
   * Defines whether to add a default root host or not.
   *
   * @default true
   * @type boolean
   */
  shouldAddRootHost?: boolean

  /**
   * Defines the root portal host name.
   *
   * @default "root"
   * @type string
   */
  rootHostName?: string

  children: ReactNode | ReactNode[]
}

const PortalProviderComponent = ({
  rootHostName = 'root',
  shouldAddRootHost = true,
  children,
}: PortalProviderProps) => {
  const parentDispatch = useContext(PortalDispatchContext)

  if (process.env.NODE_ENV === 'development') {
    if (parentDispatch && shouldAddRootHost && rootHostName === 'root') {
      console.warn(
        `[thestralui] Nested PortalProvider with shouldAddRootHost detected. ` +
          `This causes hydration mismatches. ThestralUIProvider from 'thestralui' already includes PortalProvider - ` +
          `remove the explicit PortalProvider wrapper or set shouldAddRootHost={false}.`
      )
    }
  }

  const [state, setState] = useState<PortalState>(INITIAL_STATE)
  const inheritedRenderer = useContext(PortalRendererContext)
  const [teleport] = useState(
    () => inheritedRenderer ?? getPortal().state.type === 'teleport'
  )
  const providerId = React.useId()
  const destination =
    teleport && shouldAddRootHost && rootHostName === 'root'
      ? `root-${providerId}`
      : rootHostName
  // A replacement host can overlap its predecessor during navigation.
  // Keep registrations in order so removing it restores the previous host.
  const [owners, setOwners] = useState<
    ReadonlyMap<string, readonly { id: string; managed: boolean }[]>
  >(() => new Map())
  const register = useCallback((name: string, id: string, managed: boolean) => {
    setOwners((prev) =>
      new Map(prev).set(name, [...(prev.get(name) ?? []), { id, managed }])
    )
    return () =>
      setOwners((prev) => {
        const next = new Map(prev)
        const remaining = prev.get(name)?.filter((host) => host.id !== id)
        if (remaining?.length) next.set(name, remaining)
        else next.delete(name)
        return next
      })
  }, [])
  const [modalCounts, setModalCounts] = useState<ReadonlyMap<string, number>>(
    () => new Map()
  )
  const markModal = useCallback((name: string) => {
    setModalCounts((prev) => new Map(prev).set(name, (prev.get(name) ?? 0) + 1))
    return () =>
      setModalCounts((prev) => {
        const next = new Map(prev)
        const remaining = (next.get(name) ?? 1) - 1
        if (remaining) next.set(name, remaining)
        else next.delete(name)
        return next
      })
  }, [])
  const managed = useMemo(
    () => ({ owners, register, modalCounts, markModal, isRoot: rootHostName === 'root' }),
    [owners, register, modalCounts, markModal, rootHostName]
  )

  const body = (
    <PortalRendererContext.Provider value={teleport}>
      <ManagedHostsContext.Provider value={managed}>
        <PortalDispatchContext.Provider value={setState}>
          <PortalStateContext.Provider value={state}>
            {children}
            {shouldAddRootHost && <PortalHost name={destination} />}
          </PortalStateContext.Provider>
        </PortalDispatchContext.Provider>
      </ManagedHostsContext.Provider>
    </PortalRendererContext.Provider>
  )

  const content = shouldAddRootHost ? <StackZIndexRoot>{body}</StackZIndexRoot> : body

  if (process.env.THESTRALUI_TARGET === 'web' && shouldAddRootHost) {
    return <WebPortalProvider rootHostName={rootHostName}>{content}</WebPortalProvider>
  }

  // The native host registry is global. Shadow the default destination
  // inside each OS window without replacing the app's Teleport provider.
  const scoped =
    process.env.THESTRALUI_TARGET !== 'web' && destination !== 'root' ? (
      <PortalRootContext.Provider value={destination}>
        {content}
      </PortalRootContext.Provider>
    ) : (
      content
    )

  // wrap with NativePortalProvider if teleport is available
  if (teleport && !parentDispatch) {
    return <NativePortalProvider>{scoped}</NativePortalProvider>
  }

  return scoped
}

function WebPortalProvider({
  rootHostName,
  children,
}: Required<Pick<PortalProviderProps, 'rootHostName' | 'children'>>) {
  const registry = useMemo(
    () => ({
      allPortalHosts: new Map<string, HTMLElement>(),
      hostHistory: new Map<string, Set<HTMLElement>>(),
      portalListeners: Object.create(null),
      rootHostName,
    }),
    [rootHostName]
  )
  return (
    <WebPortalContext.Provider value={registry}>{children}</WebPortalContext.Provider>
  )
}

export const PortalProvider = memo(PortalProviderComponent)
PortalProvider.displayName = 'PortalProvider'

export interface PortalHostProps {
  /**
   * Host's key or name to be used as an identifier.
   * @type string
   */
  name: string

  forwardProps?: Record<string, any>

  /**
   * Useful when trying to animate children with AnimatePresence.
   *
   * Not a part of gorhom/react-native-portal
   */
  render?: (children: React.ReactNode) => React.ReactElement
}
const defaultRenderer = (children) => <>{children}</>

export const PortalHost = memo(function PortalHost(props: PortalHostProps) {
  if (process.env.THESTRALUI_TARGET === 'web') {
    return <PortalHostWeb {...props} />
  } else {
    return <PortalHostNative {...props} />
  }
})

function PortalHostNative(props: PortalHostProps) {
  const teleport =
    useContext(PortalRendererContext) ?? getPortal().state.type === 'teleport'
  const hosts = useContext(ManagedHostsContext)
  const root = useContext(PortalRootContext)
  const register = hosts?.register
  const managed = !!props.render || !!props.forwardProps
  const id = React.useId()
  React.useLayoutEffect(
    () => register?.(props.name, id, managed),
    [managed, props.name, register, id]
  )
  if (hosts && hosts.owners.get(props.name)?.at(-1)?.id !== id) return null
  // Named Adapt slots participate in their parent layout. Only the root
  // destination is a full-window sibling that isolates modal content.
  if (teleport && !hosts) return <NativePortalHost name={props.name} />
  if (!hosts && hasPortalRelay())
    return <PortalRelay destination portalName={props.name} />
  // Imperative items and lifecycle callbacks produce React nodes. Give
  // them a destination even when ordinary children use native teleport.
  return (
    <>
      {teleport && props.name !== root && <NativePortalHost name={props.name} />}
      {teleport && props.name === root && (
        // VoiceOver excludes siblings of the modal element. The destination
        // is a sibling of the app, whereas a teleported child is not.
        <View
          position="absolute"
          inset={0}
          pointerEvents="box-none"
          collapsable={false}
          accessibilityViewIsModal={hosts?.modalCounts.has(props.name)}
        >
          <NativePortalHost name={props.name} />
        </View>
      )}
      <PortalHostNonNative {...props} />
    </>
  )
}

function PortalHostWeb(props: PortalHostProps) {
  const { allPortalHosts, portalListeners, hostHistory } = useContext(WebPortalContext)
  const hosts = useContext(ManagedHostsContext)
  const register = hosts?.register
  const id = React.useId()
  const managed = !!props.render || !!props.forwardProps
  useIsomorphicLayoutEffect(
    () => register?.(props.name, id, managed),
    [managed, props.name, register, id]
  )
  const current = hosts?.owners.get(props.name)?.at(-1)?.id
  const hostRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return
      const nodes = hostHistory.get(props.name) ?? new Set<HTMLElement>()
      nodes.add(node)
      hostHistory.set(props.name, nodes)
      allPortalHosts.set(props.name, node)
      portalListeners[props.name]?.forEach((listener) => listener(node))
      return () => {
        nodes.delete(node)
        if (!nodes.size) hostHistory.delete(props.name)
        if (allPortalHosts.get(props.name) !== node) return
        const previous = Array.from(nodes).at(-1)
        if (previous) allPortalHosts.set(props.name, previous)
        else allPortalHosts.delete(props.name)
        portalListeners[props.name]?.forEach((listener) => listener(previous ?? null))
      }
    },
    [props.name, allPortalHosts, portalListeners, hostHistory]
  )
  return (
    <div style={{ display: 'contents' }} ref={hostRef}>
      {current === id && <PortalHostNonNative {...props} />}
    </div>
  )
}

function PortalHostNonNative(props: PortalHostProps) {
  const { name, forwardProps, render = defaultRenderer } = props
  const state = usePortalState(name)
  if (forwardProps) {
    return render(
      state.map((item) => {
        let next = item.node

        // REMOVE children, can cause gnarly bugs (ask me how i know)
        const { children, ...restForwardProps } = forwardProps

        if (forwardProps) {
          return React.Children.map(next, (child) => {
            return React.isValidElement(child)
              ? React.cloneElement(child, { key: child.key, ...restForwardProps })
              : child
          })
        }

        return next
      })
    )
  }

  return render(
    state.map((item) => <React.Fragment key={item.name}>{item.node}</React.Fragment>)
  )
}
