import { createContextScope } from '../../../hooks/create-context'
import { useEvent } from '../../../runtime/event'
import * as React from 'react'
import type { FocusScopeProps } from './types'
import type { ScopedProps } from './types'

const FOCUS_SCOPE_CONTROLLER_NAME = 'FocusScopeController'

const [createFocusScopeControllerContext, createFocusScopeControllerScope] =
  createContextScope('FocusScope')

// The controller only supplies overrides. The child overlay chooses its own
// activation, keyboard loop and trapping defaults.
type FocusScopeControllerContextValue = Omit<
  FocusScopeProps,
  'children' | 'asChild' | 'enabled' | 'loop' | 'trapped'
> & {
  enabled?: FocusScopeProps['enabled']
  loop?: FocusScopeProps['loop']
  trapped?: FocusScopeProps['trapped']
}

const [FocusScopeControllerProvider, useFocusScopeControllerContext] =
  createFocusScopeControllerContext<FocusScopeControllerContextValue>(
    FOCUS_SCOPE_CONTROLLER_NAME
  )

/* -------------------------------------------------------------------------------------------------
 * FocusScopeController
 * -----------------------------------------------------------------------------------------------*/

// Keep the scope key inside the public interface. Otherwise compound components
// emit an import of ScopedProps from the private types/types subpath.
export interface FocusScopeControllerProps extends ScopedProps<FocusScopeControllerContextValue> {
  children?: React.ReactNode
}

function FocusScopeController(props: FocusScopeControllerProps) {
  const {
    __scopeFocusScope,
    children,
    enabled,
    loop,
    trapped,
    noFocus,
    onMountAutoFocus,
    onUnmountAutoFocus,
    forceUnmount,
    focusOnIdle,
  } = props

  const stableOnMountAutoFocus = useEvent(onMountAutoFocus)
  const stableOnUnmountAutoFocus = useEvent(onUnmountAutoFocus)

  return (
    <FocusScopeControllerProvider
      scope={__scopeFocusScope}
      enabled={enabled}
      loop={loop}
      trapped={trapped}
      noFocus={noFocus}
      onMountAutoFocus={
        process.env.THESTRALUI_TARGET === 'native' || onMountAutoFocus
          ? stableOnMountAutoFocus
          : undefined
      }
      onUnmountAutoFocus={
        process.env.THESTRALUI_TARGET === 'native' || onUnmountAutoFocus
          ? stableOnUnmountAutoFocus
          : undefined
      }
      forceUnmount={forceUnmount}
      focusOnIdle={focusOnIdle}
    >
      {children}
    </FocusScopeControllerProvider>
  )
}

const FocusScopeControllerComponent = FocusScopeController

export {
  createFocusScopeControllerScope,
  FocusScopeControllerComponent as FocusScopeController,
  FocusScopeControllerProvider,
  useFocusScopeControllerContext,
}
