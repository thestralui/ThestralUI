'use client'

// MIT License Copyright (c) 2020 Mo Gorhom

import { View } from '../../../styling/View'
import { useIsomorphicLayoutEffect } from '../../../runtime/layout-effect'
import { PortalRelay, portalBinding } from '../../../runtime/overlay/provider'

import { StackZIndexRoot } from '../z-index/StackZIndex'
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

// Select once for each build. Browser portals resolve the source document
// directly, so only native providers need renderer selection and modal counts.
const isWeb = process.env.THESTRALUI_TARGET === 'web'
const usePortalRenderer = isWeb ? () => false : useNativeRenderer
const useManagedHosts = isWeb ? useWebHosts : useNativeHosts

function useNativeRenderer() {
  const inheritedRenderer = useContext(PortalRendererContext)
  const [teleport] = useState(
    () => inheritedRenderer ?? !!portalBinding?.preservesContext
  )
  return teleport
}

function useRegisteredHosts() {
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
  return { owners, register }
}

function useWebHosts(rootHostName: string) {
  const { owners, register } = useRegisteredHosts()
  return useMemo(
    () => ({ owners, register, isRoot: rootHostName === 'root' }),
    [owners, register, rootHostName]
  )
}

// A native root host must isolate VoiceOver while a teleported modal is visible.
function useNativeHosts(rootHostName: string) {
  const { owners, register } = useRegisteredHosts()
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
  return useMemo(
    () => ({ owners, register, modalCounts, markModal, isRoot: rootHostName === 'root' }),
    [owners, register, modalCounts, markModal, rootHostName]
  )
}

const PortalProviderComponent = function PortalProvider({
  rootHostName = 'root',
  shouldAddRootHost = true,
  children,
}: PortalProviderProps) {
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
  const teleport = usePortalRenderer()
  // Keep the same ID allocation for descendants during hydration.
  const providerId = React.useId()
  const destination =
    !isWeb && teleport && shouldAddRootHost && rootHostName === 'root'
      ? `root-${providerId}`
      : rootHostName
  const managed = useManagedHosts(rootHostName)

  const body = (
    <ManagedHostsContext.Provider value={managed}>
      <PortalDispatchContext.Provider value={setState}>
        <PortalStateContext.Provider value={state}>
          {children}
          {shouldAddRootHost && <PortalHost name={destination} />}
        </PortalStateContext.Provider>
      </PortalDispatchContext.Provider>
    </ManagedHostsContext.Provider>
  )

  const rendered = isWeb ? (
    body
  ) : (
    <PortalRendererContext.Provider value={teleport}>
      {body}
    </PortalRendererContext.Provider>
  )
  const content = shouldAddRootHost ? (
    <StackZIndexRoot>{rendered}</StackZIndexRoot>
  ) : (
    rendered
  )

  if (isWeb && shouldAddRootHost) {
    return <WebPortalProvider rootHostName={rootHostName}>{content}</WebPortalProvider>
  }

  // The native host registry is global. Shadow the default destination
  // inside each OS window without replacing the app's Teleport provider.
  const scoped =
    !isWeb && destination !== 'root' ? (
      <PortalRootContext.Provider value={destination}>
        {content}
      </PortalRootContext.Provider>
    ) : (
      content
    )

  if (!isWeb && teleport && portalBinding && !parentDispatch) {
    return <portalBinding.PortalProvider>{scoped}</portalBinding.PortalProvider>
  }

  return scoped
}

function WebPortalProvider({
  rootHostName,
  children,
}: Required<Pick<PortalProviderProps, 'rootHostName' | 'children'>>) {
  const registry = useMemo(
    () => ({
      allPortalHosts: new Map<string, React.ComponentRef<'span'>>(),
      hostHistory: new Map<string, Set<React.ComponentRef<'span'>>>(),
      portalListeners: Object.create(null),
      rootHostName,
    }),
    [rootHostName]
  )
  return (
    <WebPortalContext.Provider value={registry}>{children}</WebPortalContext.Provider>
  )
}

export const PortalProvider = /* @__PURE__ */ memo(PortalProviderComponent)

export interface PortalHostProps {
  /**
   * Host's key or name to be used as an identifier.
   * @type string
   */
  name: string

  forwardProps?: Record<string, any>

  /**
   * Wrap the hosted children, for example to animate them with AnimatePresence.
   */
  render?: (children: React.ReactNode) => React.ReactElement
}
const defaultRenderer = (children: React.ReactNode) => <>{children}</>

export const PortalHost = /* @__PURE__ */ memo(function PortalHost(
  props: PortalHostProps
) {
  if (isWeb) {
    return <PortalHostWeb {...props} />
  } else {
    return <PortalHostNative {...props} />
  }
})

function PortalHostNative(props: PortalHostProps) {
  const teleport = useContext(PortalRendererContext) ?? !!portalBinding?.preservesContext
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
  if (teleport && portalBinding && !hosts)
    return <portalBinding.PortalHost name={props.name} fill={props.name === root} />
  if (!hosts && portalBinding?.hasRelay)
    return <PortalRelay destination portalName={props.name} />
  // Imperative items and lifecycle callbacks produce React nodes. Give
  // them a destination even when ordinary children use native teleport.
  return (
    <>
      {teleport && portalBinding && props.name !== root && (
        <portalBinding.PortalHost name={props.name} />
      )}
      {teleport && portalBinding && props.name === root && (
        // VoiceOver excludes siblings of the modal element. The destination
        // is a sibling of the app, whereas a teleported child is not.
        <View
          position="absolute"
          inset={0}
          pointerEvents="box-none"
          collapsable={false}
          accessibilityViewIsModal={hosts?.modalCounts?.has(props.name)}
        >
          <portalBinding.PortalHost name={props.name} fill />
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
    (node: React.ComponentRef<'div'> | null) => {
      if (!node) return
      const nodes = hostHistory.get(props.name) ?? new Set<React.ComponentRef<'span'>>()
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
    // The host must preserve each portaled node's own children.
    const restForwardProps = { ...forwardProps }
    delete restForwardProps.children
    return render(
      state.map((item) =>
        React.Children.map(item.node, (child) =>
          React.isValidElement(child)
            ? React.cloneElement(child, { key: child.key, ...restForwardProps })
            : child
        )
      )
    )
  }

  return render(
    state.map((item) => <React.Fragment key={item.name}>{item.node}</React.Fragment>)
  )
}
