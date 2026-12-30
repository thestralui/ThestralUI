import React from 'react'

type BoundaryView<Event, Instance> = {
  [Key in
    | 'onTouchStart'
    | 'onTouchEnd'
    | 'onTouchCancel'
    | 'onResponderGrant'
    | 'onResponderRelease'
    | 'onResponderTerminate']?: (event: Event) => void
} & { ref?: React.Ref<Instance> }

type PressBoundaryProps<Event, Instance> = BoundaryView<Event, Instance> & {
  enabled?: boolean
  stopPropagation?: boolean
  debugName?: string | null
}

function composeFirst<T extends (...args: any[]) => void>(ours: T, theirs?: T) {
  return (...args: Parameters<T>) => {
    ours(...args)
    theirs?.(...args)
  }
}

function composeLast<T extends (...args: any[]) => void>(theirs: T | undefined, ours: T) {
  return (...args: Parameters<T>) => {
    theirs?.(...args)
    ours(...args)
  }
}

export function createPressBoundary<Event, Instance>(
  claimExternalPressOwnership: (name?: string | null) => object,
  releaseExternalPressOwnership: (token: object, name?: string | null) => void,
  renderView: (props: BoundaryView<Event, Instance>) => React.ReactNode
): (props: PressBoundaryProps<Event, Instance>) => React.ReactNode {
  return function PressBoundary({
    ref: forwardedRef,
    enabled,
    stopPropagation,
    debugName,
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    onResponderGrant,
    onResponderRelease,
    onResponderTerminate,
    ...props
  }: PressBoundaryProps<Event, Instance>) {
    const tokenRef = React.useRef<object | null>(null)
    const isEnabled = enabled ?? stopPropagation ?? true

    const claim = React.useCallback((): void => {
      if (!isEnabled) return
      if (tokenRef.current) {
        releaseExternalPressOwnership(tokenRef.current, debugName)
      }
      tokenRef.current = claimExternalPressOwnership(debugName)
    }, [debugName, isEnabled])

    const release = React.useCallback((): void => {
      if (!tokenRef.current) return
      releaseExternalPressOwnership(tokenRef.current, debugName)
      tokenRef.current = null
    }, [debugName])

    React.useEffect(() => release, [release])

    return renderView({
      ref: forwardedRef,
      ...props,
      onTouchStart: composeFirst(claim, onTouchStart),
      onTouchEnd: composeLast(onTouchEnd, release),
      onTouchCancel: composeLast(onTouchCancel, release),
      onResponderGrant: composeFirst(claim, onResponderGrant),
      onResponderRelease: composeLast(onResponderRelease, release),
      onResponderTerminate: composeLast(onResponderTerminate, release),
    })
  }
}
