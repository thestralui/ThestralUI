import { createContextScope } from '@thestralui/create-context'
import { useEvent } from '@thestralui/use-event'
import * as React from 'react'
import type { FocusScopeProps } from './types'
import type { ScopedProps } from './types'

const FOCUS_SCOPE_CONTROLLER_NAME = 'FocusScopeController'

const [createFocusScopeControllerContext, createFocusScopeControllerScope] =
  createContextScope('FocusScope')

type FocusScopeControllerContextValue = Omit<FocusScopeProps, 'children'>

const [FocusScopeControllerProvider, useFocusScopeControllerContext] =
  createFocusScopeControllerContext<FocusScopeControllerContextValue>(
    FOCUS_SCOPE_CONTROLLER_NAME
  )

/* -------------------------------------------------------------------------------------------------
 * FocusScopeController
 * -----------------------------------------------------------------------------------------------*/

export interface FocusScopeControllerProps extends FocusScopeControllerContextValue {
  children?: React.ReactNode
}

function FocusScopeController(props: ScopedProps<FocusScopeControllerProps>) {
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
