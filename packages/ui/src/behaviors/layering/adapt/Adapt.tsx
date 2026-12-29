import {
  platformMatches,
  isTouchable,
  isWeb,
  useIsomorphicLayoutEffect,
} from '../../../runtime/environment'
import type {
  AllPlatforms,
  MediaQueryKey,
  StyledContext,
} from '../../../styling/types/types'
import { createStyledContext } from '../../../styling/createStyledContext'
import { useMedia } from '../../../styling/media/useMediaSubscription'
import { useIsTouchDevice } from '../../../styling/useIsTouchDevice'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { StackZIndexContext } from '../z-index/StackZIndex'
import { useAdaptContent } from './useAdaptContent'
import React, { createContext, useContext, useId } from 'react'

type AdaptSlotStore = {
  element: React.ReactNode
  version: number
  publish(element: React.ReactNode): void
  clear(): void
  notify(): void
  getSnapshot(): number
  subscribe(callback: () => void): () => void
}

function createAdaptSlotStore(): AdaptSlotStore {
  const listeners = new Set<() => void>()

  const store: AdaptSlotStore = {
    element: null,
    version: 0,
    publish(element) {
      store.element = element
    },
    clear() {
      store.element = null
    },
    notify() {
      store.version += 1
      for (const listener of listeners) {
        listener()
      }
    },
    getSnapshot() {
      return store.version
    },
    subscribe(callback) {
      listeners.add(callback)
      return () => {
        listeners.delete(callback)
      }
    },
  }

  return store
}

/**
 * Interfaces
 */

export type AdaptWhen = MediaQueryKeyString | boolean | null
export type AdaptPlatform = AllPlatforms | 'touch' | null
export type AdaptCapabilitiesValue = {
  scroll?: boolean
  overlay?: boolean
  dismiss?: boolean
}

// structurally matches @thestralui/sheet's SheetTransitionEvent (adapt cannot
// import it — sheet depends on adapt). the adapt target reports its position
// transition here so the parent can release the presence latch on real close
// completion instead of a timer.
export type AdaptTargetTransitionEvent = {
  phase: 'start' | 'end'
  cause: 'open' | 'close' | 'snap'
  finished?: boolean
}

export type AdaptTargetHandoff = {
  hidden: boolean
  skipNextAnimation?: boolean
  onTransition: (e: AdaptTargetTransitionEvent) => void
}

export type AdaptTarget<State = unknown> = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  handoff: AdaptTargetHandoff
  state: State
}

export type AdaptConfig = Pick<AdaptProps, 'when' | 'platform'>

export type AdaptParentContextI = {
  Contents: Component
  scopeName: string
  active: boolean
  setAdaptConfig: (config: AdaptConfig | null) => void
  portalName?: string
  lastScope?: string
  slot: AdaptSlotStore | null
  open?: boolean
  onOpenChange?: (open: boolean) => void
  state?: unknown
  handoff: AdaptTargetHandoff
  targetFullyHidden: boolean
  registerTarget: () => void
  unregisterTarget: () => void
  registerContents: () => void
  unregisterContents: () => void
  registerRenderCallback: () => void
  unregisterRenderCallback: () => void
}

type MediaQueryKeyString = MediaQueryKey extends string ? MediaQueryKey : never

export type AdaptRenderState<State = unknown> = {
  active: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  state: State
  handoff: AdaptTargetHandoff
}

export type AdaptProps = {
  scope?: string
  when?: AdaptWhen
  platform?: AdaptPlatform
  children:
    | React.JSX.Element
    | ((contents: React.ReactNode, adapt: AdaptRenderState) => React.ReactNode)
}

type Component = (props: any) => any

function ignoreRegistration() {}

const emptyRegistrations = {
  registerTarget: ignoreRegistration,
  unregisterTarget: ignoreRegistration,
  registerContents: ignoreRegistration,
  unregisterContents: ignoreRegistration,
  registerRenderCallback: ignoreRegistration,
  unregisterRenderCallback: ignoreRegistration,
}

const adaptDefaults = {
  Contents: null as any,
  scopeName: '',
  portalName: '',
  active: false,
  setAdaptConfig: ignoreRegistration,
  slot: null,
  handoff: {
    hidden: true,
    onTransition: ignoreRegistration,
  },
  targetFullyHidden: true,
  ...emptyRegistrations,
} satisfies AdaptParentContextI

type AdaptContextKey = keyof typeof adaptDefaults
export const AdaptContext: StyledContext<AdaptParentContextI, AdaptContextKey> =
  createStyledContext<Pick<AdaptParentContextI, AdaptContextKey>>(adaptDefaults)

const AdaptCapabilitiesContext = createContext<AdaptCapabilitiesValue>({})

const LastAdaptContextScope = createContext('')
const AdaptTargetScope = createContext<string | null>(null)
const SelectedTarget = createContext<AdaptProps | null>(null)

export const useAdaptTargetScope = () => useContext(AdaptTargetScope)

export const ProvideAdaptContext = ({
  children,
  ...context
}: AdaptParentContextI & { children: React.ReactNode }) => {
  const scope = context.scopeName || ''
  const hostScope = useContext(LastAdaptContextScope)
  // A portal can land under a different Adapt parent (e.g. a Select sheet
  // inside Dialog). Keep the scope captured with its content and slot.
  const lastScope =
    process.env.THESTRALUI_TARGET === 'web'
      ? hostScope || context.lastScope
      : context.lastScope || hostScope

  return (
    <LastAdaptContextScope value={lastScope || ''}>
      <AdaptContext.Provider scope={scope} lastScope={lastScope} {...context}>
        {children}
      </AdaptContext.Provider>
    </LastAdaptContextScope>
  )
}

export const useAdaptContext = (scope?: string) => {
  const lastScope = useContext(LastAdaptContextScope)
  const adaptScope = scope ?? lastScope
  return AdaptContext.useStyledContext(adaptScope)
}

/**
 * Hooks
 */

type AdaptParentProps = {
  children?: React.ReactNode
  // the children the user gave the adapting component, where their <Adapt /> lives.
  // AdaptParent's own children are that component's internals, one wrapper deep.
  adaptChildren?: React.ReactNode
  Contents?: AdaptParentContextI['Contents']
  scope: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  state?: unknown
}

// an <Adapt /> written into the adapting component's children is read off the
// element tree during render. learning it from the child's layout effect left
// every consumer seeing "inactive" on the first commit, so an adapted Select
// mounted SelectInlineImpl and swapped it for SelectSheetImpl one commit later,
// remounting the whole subtree. only direct children are scanned, descending
// into fragments: any deeper and a nested adapting component's own <Adapt />
// would adapt this one too. Children.toArray already flattens arrays and drops
// false, so `{cond && <Adapt />}` still reads. an <Adapt /> that a userland
// component renders is not in this tree, so it reports itself from its effect
// instead and still costs that extra commit.
function findAdaptConfigs(children: React.ReactNode, scope: string): AdaptProps[] {
  const targets: AdaptProps[] = []
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement(child)) continue

    if (child.type === React.Fragment) {
      const found = findAdaptConfigs(
        (child.props as { children?: React.ReactNode }).children,
        scope
      )
      targets.push(...found)
      continue
    }

    if (child.type === Adapt) {
      const childProps = child.props as AdaptProps
      if (childProps.scope == null || childProps.scope === scope) {
        targets.push(childProps)
      }
    }
  }

  return targets
}

function createRegistrations(scope: string) {
  // Target and render registrations drive callback-only transitions. Content
  // markers are needed only for the development warning about empty targets.
  let targets = 0
  let renders = 0
  let contents = 0
  const callbacks = {
    ...emptyRegistrations,
    registerTarget() {
      targets++
      if (process.env.NODE_ENV === 'development' && targets > 1) {
        console.error(
          `Adapt expected exactly one target in scope "${scope}", but ${targets} targets registered.`
        )
      }
    },
    unregisterTarget() {
      if (targets) targets--
    },
    registerRenderCallback() {
      renders++
    },
    unregisterRenderCallback() {
      if (renders) renders--
    },
  }
  if (process.env.NODE_ENV === 'development') {
    callbacks.registerContents = () => {
      contents++
    }
    callbacks.unregisterContents = () => {
      if (contents) contents--
    }
  }
  return {
    isCallbackOnly: () => renders > 0 && !targets,
    isEmpty:
      process.env.NODE_ENV === 'development'
        ? () => !targets && !contents && !renders
        : undefined,
    callbacks,
  }
}

const useRegistrationWarning =
  process.env.NODE_ENV !== 'development'
    ? ignoreRegistration
    : function useRegistrationWarning(
        scope: string,
        active: boolean,
        rawActiveRef: React.RefObject<boolean>,
        registrations: ReturnType<typeof createRegistrations>
      ) {
        React.useEffect(() => {
          if (!active) return
          const timer = setTimeout(() => {
            if (rawActiveRef.current && registrations.isEmpty?.()) {
              console.error(
                `Adapt is active in scope "${scope}" but no target registered with useAdaptTarget(), Adapt.Contents marker, or render callback consumed it.`
              )
            }
          })
          return () => clearTimeout(timer)
        }, [active, rawActiveRef, registrations, scope])
      }

export const AdaptParent = ({
  children,
  adaptChildren,
  Contents,
  scope,
  open,
  onOpenChange,
  state,
}: AdaptParentProps) => {
  const id = useId()
  const portalName = `AdaptPortal${scope}${id}`

  const [slot] = React.useState(createAdaptSlotStore)

  const targets = React.useMemo(() => {
    const direct = findAdaptConfigs(adaptChildren, scope)
    return direct.length ? direct : findAdaptConfigs(children, scope)
  }, [adaptChildren, children, scope])
  const matches = useAdaptMatcher()
  const matchingIndex = targets.findIndex(matches)
  const [previousIndex, setPreviousIndex] = React.useState(0)
  useIsomorphicLayoutEffect(() => {
    if (matchingIndex >= 0) setPreviousIndex(matchingIndex)
  }, [matchingIndex])
  // Keep the exiting target until it reports that its close has finished.
  const staticConfig =
    targets[matchingIndex < 0 ? previousIndex : matchingIndex] ?? targets[0]
  const [publishedConfig, setPublishedConfig] = React.useState<AdaptConfig | null>(null)
  const config = staticConfig ?? publishedConfig
  const rawActive = matches(config)

  // Publish before child layout effects can call setAdaptConfig.
  const staticConfigRef = React.useRef(staticConfig)
  React.useInsertionEffect(() => {
    staticConfigRef.current = staticConfig
  }, [staticConfig])

  const setAdaptConfig = React.useCallback((config: AdaptConfig | null) => {
    if (staticConfigRef.current) return
    setPublishedConfig(config)
  }, [])

  const [exiting, setExiting] = React.useState(false)
  const [present, setPresent] = React.useState(false)
  const [targetFullyHidden, setTargetFullyHidden] = React.useState(!open)
  const rawActiveRef = React.useRef(false)
  const openRef = React.useRef(open)
  const [previousTarget, setPreviousTarget] = React.useState<
    'initial' | 'active' | 'hidden'
  >('initial')

  // A removed target cannot report an exit. Release its slot immediately.
  const shouldStartExit = !!config && !rawActive && present && Boolean(open)
  const active = rawActive || (!!config && exiting) || shouldStartExit
  const targetHidden = !rawActive
  const skipNextAnimation = Boolean(rawActive && previousTarget === 'hidden' && open)

  useIsomorphicLayoutEffect(() => {
    if (shouldStartExit) setExiting(true)
    else if ((rawActive || !config) && exiting) setExiting(false)
    if (rawActive || !active) setPresent(rawActive)

    // committed snapshot: skipNextAnimation compares the next render against
    // these, and onTransition reads them non-reactively
    rawActiveRef.current = rawActive
    openRef.current = open
    setPreviousTarget((last) =>
      rawActive ? 'active' : last === 'initial' ? 'initial' : 'hidden'
    )

    // An active exit waits for its close-complete transition.
    if (open && rawActive) setTargetFullyHidden(false)
    else if (!active) setTargetFullyHidden(true)
  }, [active, config, exiting, open, rawActive, shouldStartExit])

  const closing = React.useRef(false)
  const handoff = React.useMemo<AdaptTargetHandoff>(
    () => ({
      hidden: targetHidden,
      skipNextAnimation,
      onTransition(e) {
        closing.current = e.cause === 'close' && e.phase === 'start'
        // only act on completed transitions; a started or interrupted
        // (finished === false) transition leaves the latch as-is.
        if (e.phase !== 'end' || e.finished === false) return

        if (e.cause !== 'close' || (openRef.current && rawActiveRef.current)) {
          setTargetFullyHidden(false)
          return
        }

        setTargetFullyHidden(true)
        setExiting(false)
        if (!rawActiveRef.current) setPresent(false)
      },
    }),
    [skipNextAnimation, targetHidden]
  )

  const registry = React.useMemo(() => createRegistrations(scope), [scope])
  useRegistrationWarning(scope, active, rawActiveRef, registry)
  const registrations = registry.callbacks
  // A plain render callback has no transition owner. After child effects
  // run, finish immediately unless a target or a close animation took over.
  React.useEffect(() => {
    if (open && rawActive) {
      closing.current = false
      return
    }
    if (active && !closing.current && registry.isCallbackOnly()) {
      handoff.onTransition({ phase: 'end', cause: 'close', finished: true })
    }
  }, [active, handoff, open, rawActive, registry])

  const FinalContents = Contents || AdaptSlotContents

  return (
    <LastAdaptContextScope value={scope}>
      <ProvideAdaptContext
        Contents={FinalContents}
        active={active}
        setAdaptConfig={setAdaptConfig}
        // A named native Teleport takes its children out of Yoga flow. Without
        // a target, leave the body in the panel so it measures its full size.
        // Keep a stable portal across breakpoint changes for configured targets.
        portalName={isWeb || config ? portalName : undefined}
        scopeName={scope}
        slot={slot}
        open={open}
        onOpenChange={onOpenChange}
        state={state}
        handoff={handoff}
        targetFullyHidden={targetFullyHidden}
        {...registrations}
      >
        <SelectedTarget value={targets.length > 1 ? staticConfig : null}>
          {children}
        </SelectedTarget>
      </ProvideAdaptContext>
    </LastAdaptContextScope>
  )
}

/**
 * Components
 */

function useAdaptRegistration(
  active: boolean,
  context: AdaptParentContextI,
  kind: 'Contents' | 'RenderCallback' | 'Target'
) {
  const register = context[`register${kind}`]
  const unregister = context[`unregister${kind}`]
  useIsomorphicLayoutEffect(() => {
    if (!active) return
    register.call(context)
    return () => unregister.call(context)
  }, [active, register, unregister])
}

export const AdaptContents = ({ scope, ...rest }: { scope?: string }) => {
  const context = useAdaptContext(scope)

  if (!context?.Contents) {
    throw new Error(
      process.env.NODE_ENV === 'production'
        ? `github.com/roopism/thestralUI`
        : `You're rendering a ThestralUI <Adapt /> component without nesting it inside a parent that is able to adapt.`
    )
  }

  useAdaptRegistration(context.active, context, 'Contents')

  // forwards props
  return (
    <AdaptTargetScope value={null}>
      {React.createElement(context.Contents, { ...rest, scope, key: `stable` })}
    </AdaptTargetScope>
  )
}

export const Adapt = withStaticProperties(
  function Adapt(props: AdaptProps) {
    const { children, platform, scope, when } = props
    const context = useAdaptContext(scope)
    const selected = useContext(SelectedTarget)
    const enabled = context.active && (!selected || selected === props)
    const isRenderCallback = typeof children === 'function'

    // only reaches the parent when it could not read this element off its own
    // children, i.e. a userland component renders the <Adapt />
    useIsomorphicLayoutEffect(() => {
      context.setAdaptConfig({ when, platform })
      return () => {
        context.setAdaptConfig(null)
      }
    }, [when, platform, context.setAdaptConfig])

    useAdaptRegistration(enabled && isRenderCallback, context, 'RenderCallback')

    let output: React.ReactNode

    if (isRenderCallback) {
      output = children(<AdaptContents scope={context.scopeName} />, {
        active: enabled,
        ...adaptTarget(context),
      })
    } else {
      output = children
    }

    return (
      <AdaptTargetScope value={context.scopeName}>
        <StackZIndexContext>{!enabled ? null : output}</StackZIndexContext>
      </AdaptTargetScope>
    )
  },
  {
    Contents: AdaptContents,
  }
)

function AdaptSlotContents({ scope }: { scope?: string }) {
  const { slot } = useAdaptContext(scope)

  const snapshot = slot?.getSnapshot ?? emptySnapshot
  React.useSyncExternalStore(slot?.subscribe ?? emptySubscribe, snapshot, snapshot)
  return slot?.element ?? null
}

export const AdaptPortalContents = (props: {
  children: React.ReactNode
  scope?: string
}) => {
  const { children, scope } = props
  const { active: isActive, slot, portalName, Contents } = useAdaptContext(scope)
  const { inline, destination } = useAdaptContent(
    children,
    Contents === AdaptSlotContents ? portalName : undefined,
    isActive
  )
  const publishedRef = React.useRef<{
    isActive: boolean
    element: React.ReactNode
  } | null>(null)

  // Publish the live element value after every commit. Do not memoize this handoff
  // on a dep array: stale element deps caused the Sheet overlay-hoist regression
  // this replaces. Comparing against what was actually published is safe, and
  // keeps an unchanged element from re-rendering every slot consumer.
  useIsomorphicLayoutEffect(() => {
    if (!slot) return

    const published = publishedRef.current
    if (published?.isActive === isActive && published.element === destination) {
      return
    }

    publishedRef.current = { isActive, element: destination }

    if (isActive) {
      slot.publish(destination)
    } else {
      slot.clear()
    }

    slot.notify()
  })

  useIsomorphicLayoutEffect(() => {
    return () => {
      if (publishedRef.current?.isActive) {
        slot?.clear()
        slot?.notify()
      }
      publishedRef.current = null
    }
  }, [slot])

  return <>{inline}</>
}

const emptySubscribe = () => ignoreRegistration
const emptySnapshot = () => 0

function useAdaptMatcher() {
  const media = useMedia()
  const touchDevice = useIsTouchDevice()
  const touch = isWeb ? touchDevice : isTouchable
  return (config: AdaptConfig | null) => {
    const when = config?.when
    const platform = config?.platform
    if (platform && !(platform === 'touch' ? touch : platformMatches(platform)))
      return false
    if (typeof when === 'string' && when) return media[when]
    return when === true || !!platform
  }
}

export const useAdaptIsActive = (scope?: string) => {
  return useAdaptContext(scope).active
}

export function useAdaptTarget<State = unknown>(
  scope?: string
): AdaptTarget<State> | null {
  const context = useAdaptContext(scope)
  const targetScope = useAdaptTargetScope()
  const active =
    context.active && (scope !== undefined || targetScope === context.scopeName)
  useAdaptRegistration(active, context, 'Target')
  return active ? adaptTarget<State>(context) : null
}

function adaptTarget<State>(context: AdaptParentContextI): AdaptTarget<State> {
  return {
    open: context.open,
    onOpenChange: context.onOpenChange,
    handoff: context.handoff,
    state: context.state as State,
  }
}

// lets an adapt target declare what its container already provides, so content
// need not double up on it. currently write-only: Sheet declares all three when
// it is the target, but nothing reads them back. Dialog.Overlay, Dialog.Close
// and Select instead check useAdaptIsActive() directly, which assumes the
// target is a Sheet. reading capabilities there is what would make a non-Sheet
// target (the render callback, or a custom useAdaptTarget container) correct.
export const AdaptCapabilities = ({
  children,
  scroll,
  overlay,
  dismiss,
}: AdaptCapabilitiesValue & { children?: React.ReactNode }) => {
  const parent = useContext(AdaptCapabilitiesContext)
  const value = React.useMemo(
    () => ({
      scroll: scroll ?? parent.scroll,
      overlay: overlay ?? parent.overlay,
      dismiss: dismiss ?? parent.dismiss,
    }),
    [dismiss, overlay, parent.dismiss, parent.overlay, parent.scroll, scroll]
  )

  return <AdaptCapabilitiesContext value={value}>{children}</AdaptCapabilitiesContext>
}

export const useAdaptedCapabilities = () => {
  return useContext(AdaptCapabilitiesContext)
}
