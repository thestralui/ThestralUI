import type { PressGestureConfig as PressConfig } from './contracts/pointer'
import { isPressStale, type PressOwnershipState } from './pressOwnership'
import { createPressGesture } from './pressGesture'
import { createGlobalState } from './globalState'
import type { GestureState } from './types'

const state = createGlobalState<GestureState>(`gesture`, {
  enabled: false,
  Gesture: null,
  GestureDetector: null,
  ScrollView: null,
  RootView: null,
})

type GestureEnabledFreezeState = {
  frozen: boolean
  enabled: boolean
  warned: boolean
}

const GESTURE_ENABLED_FREEZE_KEY = '__thestralui_gesture_enabled_freeze__'

function getGestureEnabledFreezeState(): GestureEnabledFreezeState {
  const g = globalThis as typeof globalThis & {
    [GESTURE_ENABLED_FREEZE_KEY]?: GestureEnabledFreezeState
  }

  if (!g[GESTURE_ENABLED_FREEZE_KEY]) {
    g[GESTURE_ENABLED_FREEZE_KEY] = {
      frozen: false,
      enabled: false,
      warned: false,
    }
  }

  return g[GESTURE_ENABLED_FREEZE_KEY]!
}

function warnGestureEnabledMutationIgnored(source: string) {
  const freezeState = getGestureEnabledFreezeState()

  if (freezeState.warned || process.env.NODE_ENV === 'production') {
    return
  }

  freezeState.warned = true

  console.warn(
    `[ThestralUI] Ignored ${source} because gesture handler press events were already ` +
      `${freezeState.enabled ? 'enabled' : 'disabled'} when ThestralUIProvider mounted. ` +
      `Configure gesture handler mode before the first render.`
  )
}

export function canChangeGestureHandlerEnabled(
  nextEnabled: boolean,
  source: string
): boolean {
  const freezeState = getGestureEnabledFreezeState()

  if (!freezeState.frozen || freezeState.enabled === nextEnabled) {
    return true
  }

  warnGestureEnabledMutationIgnored(source)
  return false
}

// Shared between the existing ESM and CJS entries. Allocate on first press.
const ownership = createGlobalState<PressOwnershipState>('press_state', {
  owner: null,
  ownerSource: null,
  ownerPointerId: null,
  timestamp: 0,
})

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
  const pressState = ownership.get()
  pressState.owner = null
  pressState.ownerSource = null
  pressState.ownerPointerId = null
  pressState.timestamp = 0
}

function resetStaleOwner(now: number) {
  if (isPressStale(ownership.get().timestamp, now)) {
    resetPressOwner()
  }
}

export function claimExternalPressOwnership(
  _debugName?: string | null
): ExternalPressOwnershipToken {
  const now = Date.now()
  resetStaleOwner(now)

  const pressState = ownership.get()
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
  if (!token || ownership.get().owner !== token) {
    return
  }
  resetPressOwner()
}

export function hasExternalPressOwnership(): boolean {
  resetStaleOwner(Date.now())
  return ownership.get().ownerSource === 'external'
}

export function getGestureHandler(): GestureHandlerAccessor {
  return {
    get isEnabled(): boolean {
      return state.get().enabled
    },
    get state(): GestureState {
      return state.get()
    },
    set(updates: Partial<GestureState>): void {
      if (
        updates.enabled !== undefined &&
        !canChangeGestureHandlerEnabled(updates.enabled, 'getGestureHandler().set()')
      ) {
        return
      }

      Object.assign(state.get(), updates)
    },

    disable(): void {
      if (!canChangeGestureHandlerEnabled(false, 'getGestureHandler().disable()')) {
        return
      }

      state.get().enabled = false
    },

    createPressGesture(config: PressGestureConfig): any {
      return createPressGesture(
        state.get().Gesture,
        config,
        ownership.get(),
        resetStaleOwner,
        resetPressOwner
      )
    },
  }
}
