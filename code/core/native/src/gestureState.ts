import type { PressGestureConfig as PressConfig } from './contracts/pointer'
import { isPressStale, type PressOwnershipState } from './pressOwnership'
import { createPressGesture } from './pressGesture'
import { getGestures } from './runtime'
import type { GestureState } from './types'

function press(): GestureState {
  return (getGestures().press ??= {
    enabled: false,
    Gesture: null,
    GestureDetector: null,
    ScrollView: null,
    RootView: null,
  } as GestureState) as GestureState
}

// A sheet can opt into native pans without enabling gesture presses.
export function getSheetGestureHandlerState(): GestureState {
  return (getGestures().sheet as GestureState | undefined) ?? press()
}

function ownership(): PressOwnershipState {
  return (getGestures().ownership ??= {
    owner: null,
    ownerSource: null,
    ownerPointerId: null,
    timestamp: 0,
  }) as PressOwnershipState
}

export function canChangeGestureHandlerEnabled(
  nextEnabled: boolean,
  source: string
): boolean {
  const freeze = getGestures().freeze
  if (!freeze || freeze.enabled === nextEnabled) return true
  if (!freeze.warned && process.env.NODE_ENV !== 'production') {
    freeze.warned = true
    console.warn(
      `[ThestralUI] Ignored ${source} because gesture handler press events were already ` +
        `${freeze.enabled ? 'enabled' : 'disabled'} when ThestralUIProvider mounted. ` +
        'Configure gesture handler mode before the first render.'
    )
  }
  return false
}

// The legacy accessor passes through the native gesture event.
export type PressGestureConfig = PressConfig<any>

export interface GestureHandlerAccessor {
  readonly isEnabled: boolean
  readonly state: GestureState
  set(updates: Partial<GestureState>): void
  disable(): void
  createPressGesture(config: PressGestureConfig): any
}

export type ExternalPressOwnershipToken = object

function resetPressOwner() {
  const pressState = ownership()
  pressState.owner = null
  pressState.ownerSource = null
  pressState.ownerPointerId = null
  pressState.timestamp = 0
}

function resetStaleOwner(now: number) {
  if (isPressStale(ownership().timestamp, now)) {
    resetPressOwner()
  }
}

export function claimExternalPressOwnership(
  _debugName?: string | null
): ExternalPressOwnershipToken {
  const now = Date.now()
  resetStaleOwner(now)

  const pressState = ownership()
  const token = {}

  pressState.owner = token
  pressState.ownerSource = 'external'
  pressState.timestamp = now

  return token
}

export function releaseExternalPressOwnership(
  token: ExternalPressOwnershipToken | null | undefined,
  debugName?: string | null
): void
export function releaseExternalPressOwnership(
  token: ExternalPressOwnershipToken | null | undefined,
  _debugName?: string | null
): void {
  if (!token || ownership().owner !== token) {
    return
  }
  resetPressOwner()
}

export function hasExternalPressOwnership(): boolean {
  resetStaleOwner(Date.now())
  return ownership().ownerSource === 'external'
}

export function getGestureHandler(): GestureHandlerAccessor {
  return {
    get isEnabled(): boolean {
      return press().enabled
    },
    get state(): GestureState {
      return press()
    },
    set(updates: Partial<GestureState>): void {
      if (
        updates.enabled !== undefined &&
        !canChangeGestureHandlerEnabled(updates.enabled, 'getGestureHandler().set()')
      ) {
        return
      }

      Object.assign(press(), updates)
    },

    disable(): void {
      if (!canChangeGestureHandlerEnabled(false, 'getGestureHandler().disable()')) {
        return
      }

      press().enabled = false
    },

    createPressGesture(config: PressGestureConfig): any {
      return createPressGesture(
        press().Gesture,
        config,
        ownership(),
        resetStaleOwner,
        resetPressOwner
      )
    },
  }
}
