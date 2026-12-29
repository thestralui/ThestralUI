import React from 'react'
import type { ViewInstance, ViewProps } from 'react-native'

type PressBoundaryProps = ViewProps & {
  ref?: React.Ref<ViewInstance>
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

export function createPressBoundary(
  claimExternalPressOwnership: (name?: string | null) => object,
  releaseExternalPressOwnership: (token: object, name?: string | null) => void,
  renderView: (props: ViewProps & { ref?: React.Ref<ViewInstance> }) => React.ReactNode
): (props: PressBoundaryProps) => React.ReactNode {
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
  }: PressBoundaryProps) {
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
