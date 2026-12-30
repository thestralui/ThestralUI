'use client'

import {
  createContext,
  createElement,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
} from 'react'
type Escape = () => void
const PortalHandlers = createContext<Set<Escape> | null>(null)

export type NativeLayerProps = {
  layer: 'inline' | 'portal'
  children?: ReactNode
  handlers?: Set<Escape>
  onEscape?: Escape
  containsFocus?: boolean
  title: string
}

export function createNativeLayer(
  controlHost: (
    name: 'CommandScope'
  ) => React.ComponentType<Record<string, unknown>> | null,
  getNativeCapabilities: () => {
    platform: string
    modules: { ThestralBehaviours?: unknown }
  }
): (props: NativeLayerProps) => ReactNode {
  // controlHost returns a cached native component, resolved lazily on first use.
  function Scope(props: { children?: ReactNode; [key: string]: unknown }) {
    const Host = controlHost('CommandScope')
    return Host ? createElement(Host, props) : props.children
  }

  /** A portal and its dismissable content share one responder. Inline layers
   * have no layout box, so register their shortcut beside the existing child. */
  return function NativeLayer({
    children,
    layer,
    handlers,
    onEscape,
    containsFocus,
    title,
  }: NativeLayerProps): ReactNode {
    const parent = useContext(PortalHandlers)
    const inline = layer === 'inline'
    const id = useId()
    const current = useRef<Escape | undefined>(undefined)
    useLayoutEffect(() => {
      current.current = onEscape
      if (inline && onEscape) parent?.add(onEscape)
      return () => {
        current.current = undefined
        if (inline && onEscape) parent?.delete(onEscape)
      }
    }, [inline, parent, onEscape])

    const content = (
      <PortalHandlers.Provider value={handlers ?? null}>
        {children}
      </PortalHandlers.Provider>
    )
    const { platform, modules } = getNativeCapabilities()
    if (!modules.ThestralBehaviours) return content
    const shortcut =
      inline && parent ? null : (
        <Scope
          accessible={false}
          pointerEvents={inline ? 'none' : 'box-none'}
          style={inline ? { position: 'absolute' } : { flex: 1 }}
          {...(platform === 'ios' && { containsFocus: !!containsFocus })}
          commands={onEscape ? [{ id, key: 'Escape', title, enabled: true }] : []}
          onInvoke={({ nativeEvent }: { nativeEvent: { value: string } }) => {
            if (nativeEvent.value === id) current.current?.()
          }}
        >
          {inline ? null : content}
        </Scope>
      )
    return inline ? (
      <>
        {shortcut}
        {content}
      </>
    ) : (
      shortcut
    )
  }
}
