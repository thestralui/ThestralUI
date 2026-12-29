'use client'

type Props = Record<string, any>

// Forward responder events to the document bridge before stripping non-DOM props.
const nativeHostProp =
  /^(?:collapsable|focusable|accessible|accessibilityDisabled|on(?:Responder(?:End|Grant|Move|Reject|Release|Start|Terminate|TerminationRequest)|(?:Move|Scroll|SelectionChange|Start)ShouldSetResponder(?:Capture)?))$/

export function bindPropsTransform<State>(
  isValidElement: (element: unknown) => element is { type: unknown },
  useElementLayout: (state: State, onLayout: Props['onLayout']) => void,
  useResponderEvents: (state: State, props?: Props) => void
) {
  return function usePropsTransform(elementType: unknown, props: Props, state: State) {
    // Cloned JSX targets need the same subscriptions as native string tags.
    const tag = isValidElement(elementType) ? elementType.type : elementType
    const host = typeof tag === 'string' ? props : undefined
    const { onLayout, hrefAttrs, ...output } = host || {}
    useElementLayout(state, onLayout)
    useResponderEvents(state, host)
    if (!host) return

    for (const key in output) {
      if (nativeHostProp.test(key)) delete output[key]
    }
    if (output.href && hrefAttrs) {
      const { download, rel, target } = hrefAttrs
      if (download != null) output.download = download
      if (rel) output.rel = rel
      if (typeof target === 'string')
        output.target = target[0] === '_' ? target : `_${target}`
    }
    return output
  }
}

export function bindChildren<
  Ancestor,
  Views extends { View: unknown; TextAncestor?: Ancestor },
  Result,
>(
  views: Views,
  use: (ancestor: Ancestor) => unknown,
  createOptimizedView: (
    children: unknown,
    props: Props,
    views: Views,
    isInText: boolean
  ) => Result,
  isTest: () => boolean
) {
  return function useChildren(elementType: unknown, children: unknown, props: Props) {
    // Read the optional context even on passthrough renders. React.use keeps
    // hook order stable when a child changes from a nested text run to a view.
    const isInText = views.TextAncestor ? Boolean(use(views.TextAncestor)) : false
    if (isTest()) return
    if (elementType === views.View && views.TextAncestor) {
      return createOptimizedView(children, props, views, isInText)
    }
  }
}
