/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 *
 * @format
 */

const DELAY = 'DELAY'
const ERROR = 'ERROR'
const LONG_PRESS_DETECTED = 'LONG_PRESS_DETECTED'
const NOT_RESPONDER = 'NOT_RESPONDER'
const RESPONDER_ACTIVE_LONG_PRESS_START = 'RESPONDER_ACTIVE_LONG_PRESS_START'
const RESPONDER_ACTIVE_PRESS_START = 'RESPONDER_ACTIVE_PRESS_START'
const RESPONDER_INACTIVE_PRESS_START = 'RESPONDER_INACTIVE_PRESS_START'
const RESPONDER_GRANT = 'RESPONDER_GRANT'
const RESPONDER_RELEASE = 'RESPONDER_RELEASE'
const RESPONDER_TERMINATED = 'RESPONDER_TERMINATED'
const Transitions = Object.freeze({
  NOT_RESPONDER: {
    DELAY: ERROR,
    RESPONDER_GRANT: RESPONDER_INACTIVE_PRESS_START,
    RESPONDER_RELEASE: ERROR,
    RESPONDER_TERMINATED: ERROR,
    LONG_PRESS_DETECTED: ERROR,
  },
  RESPONDER_INACTIVE_PRESS_START: {
    DELAY: RESPONDER_ACTIVE_PRESS_START,
    RESPONDER_GRANT: ERROR,
    RESPONDER_RELEASE: NOT_RESPONDER,
    RESPONDER_TERMINATED: NOT_RESPONDER,
    LONG_PRESS_DETECTED: ERROR,
  },
  RESPONDER_ACTIVE_PRESS_START: {
    DELAY: ERROR,
    RESPONDER_GRANT: ERROR,
    RESPONDER_RELEASE: NOT_RESPONDER,
    RESPONDER_TERMINATED: NOT_RESPONDER,
    LONG_PRESS_DETECTED: RESPONDER_ACTIVE_LONG_PRESS_START,
  },
  RESPONDER_ACTIVE_LONG_PRESS_START: {
    DELAY: ERROR,
    RESPONDER_GRANT: ERROR,
    RESPONDER_RELEASE: NOT_RESPONDER,
    RESPONDER_TERMINATED: NOT_RESPONDER,
    LONG_PRESS_DETECTED: RESPONDER_ACTIVE_LONG_PRESS_START,
  },
  ERROR: {
    DELAY: NOT_RESPONDER,
    RESPONDER_GRANT: RESPONDER_INACTIVE_PRESS_START,
    RESPONDER_RELEASE: NOT_RESPONDER,
    RESPONDER_TERMINATED: NOT_RESPONDER,
    LONG_PRESS_DETECTED: NOT_RESPONDER,
  },
} as const)

type State = keyof typeof Transitions
type Signal = keyof (typeof Transitions)[State]
type Point = { pageX: number; pageY: number }
// Contact callbacks share these methods across React key events and
// normalized touch responders. Only movement guarantees coordinates.
type PressEvent = Pick<
  React.SyntheticEvent,
  | 'persist'
  | 'isDefaultPrevented'
  | 'isPropagationStopped'
  | 'preventDefault'
  | 'stopPropagation'
> & {
  nativeEvent: Partial<Point> & {
    type?: string
    key?: string
    changedTouches?: ArrayLike<Point>
    touches?: ArrayLike<Point>
  }
}
type MoveEvent = PressEvent & { nativeEvent: Point }
type KeyPress = React.KeyboardEvent<HTMLElement> & { target: HTMLElement }
type KeyRelease = KeyboardEvent & React.SyntheticEvent<HTMLElement, KeyboardEvent>
type Config = {
  disabled?: boolean | null
  cancelable?: boolean | null
  delayPressStart?: number | null
  delayPressEnd?: number | null
  delayLongPress?: number | null
  onPressStart?(event: PressEvent): void
  onPressEnd?(event: PressEvent): void
  onPressChange?: (pressed: boolean) => void
  onLongPress?(event: PressEvent): void
  onPressMove?(event: MoveEvent): void
  onPress?: (event: React.MouseEvent<HTMLElement> | KeyRelease) => void
}

const isActiveSignal = (signal: State) =>
  signal === RESPONDER_ACTIVE_PRESS_START || signal === RESPONDER_ACTIVE_LONG_PRESS_START

const isButtonRole = (
  element: { getAttribute?(name: string): string | null } | null | undefined
) => element?.getAttribute?.('role') === 'button'

const isPressStartSignal = (signal: State) =>
  signal === RESPONDER_INACTIVE_PRESS_START ||
  signal === RESPONDER_ACTIVE_PRESS_START ||
  signal === RESPONDER_ACTIVE_LONG_PRESS_START

const isTerminalSignal = (signal: Signal) =>
  signal === RESPONDER_TERMINATED || signal === RESPONDER_RELEASE

// Key release is observed on the owner document, outside React's event
// delegation. Keep keyboard callbacks consistent with the original press.
function keyboardPress(event: KeyboardEvent, owner: HTMLElement) {
  return new Proxy(event, {
    get(target, key) {
      if (key === 'nativeEvent') return target
      if (key === 'currentTarget') return owner
      if (key === 'persist') return () => {}
      if (key === 'isDefaultPrevented') return () => target.defaultPrevented
      if (key === 'isPropagationStopped') return () => target.cancelBubble
      const value = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  }) as KeyRelease
}

const spaceRoles = new Set<string | null>([
  'button',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'option',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
])

const isValidKeyPress = (event: KeyPress) => {
  const key = event.key
  const target = event.target
  const role = target.getAttribute('role')
  const isSpacebar = key === ' ' || key === 'Spacebar'
  return key === 'Enter' || (isSpacebar && spaceRoles.has(role))
}

const DEFAULT_LONG_PRESS_DELAY_MS = 450 // 500 - 50

const DEFAULT_PRESS_DELAY_MS = 50
/**
 * =========================== PressResponder Tutorial ===========================
 *
 * The `PressResponder` class helps you create press interactions by analyzing the
 * geometry of elements and observing when another responder (e.g. ScrollView)
 * has stolen the touch lock. It offers hooks for your component to provide
 * interaction feedback to the user:
 *
 * - When a press has activated (e.g. highlight an element)
 * - When a press has deactivated (e.g. un-highlight an element)
 * - When a press sould trigger an action, meaning it activated and deactivated
 *   while within the geometry of the element without the lock being stolen.
 *
 * A high quality interaction isn't as simple as you might think. There should
 * be a slight delay before activation. Moving your finger beyond an element's
 * bounds should trigger deactivation, but moving the same finger back within an
 * element's bounds should trigger reactivation.
 *
 * In order to use `PressResponder`, do the following:
 *
 *     const pressResponder = new PressResponder(config);
 *
 * 2. Choose the rendered component who should collect the press events. On that
 *    element, spread `pressability.getEventHandlers()` into its props.
 *
 *    return (
 *      <View {...this.state.pressResponder.getEventHandlers()} />
 *    );
 *
 * 3. Reset `PressResponder` when your component unmounts.
 *
 *    componentWillUnmount() {
 *      this.state.pressResponder.reset();
 *    }
 *
 * ==================== Implementation Details ====================
 *
 * `PressResponder` only assumes that there exists a `HitRect` node. The `PressRect`
 * is an abstract box that is extended beyond the `HitRect`.
 *
 * # Geometry
 *
 *  ┌────────────────────────┐
 *  │  ┌──────────────────┐  │ - Presses start anywhere within `HitRect`.
 *  │  │  ┌────────────┐  │  │
 *  │  │  │ VisualRect │  │  │
 *  │  │  └────────────┘  │  │ - When pressed down for sufficient amount of time
 *  │  │    HitRect       │  │   before letting up, `VisualRect` activates.
 *  │  └──────────────────┘  │
 *  │       Out Region   o   │
 *  └────────────────────│───┘
 *                       └────── When the press is released outside the `HitRect`,
 *                               the responder is NOT eligible for a "press".
 *
 * # State Machine
 *
 * ┌───────────────┐ ◀──── RESPONDER_RELEASE
 * │ NOT_RESPONDER │
 * └───┬───────────┘ ◀──── RESPONDER_TERMINATED
 *     │
 *     │ RESPONDER_GRANT (HitRect)
 *     │
 *     ▼
 * ┌─────────────────────┐          ┌───────────────────┐              ┌───────────────────┐
 * │ RESPONDER_INACTIVE_ │  DELAY   │ RESPONDER_ACTIVE_ │  T + DELAY   │ RESPONDER_ACTIVE_ │
 * │ PRESS_START         ├────────▶ │ PRESS_START       ├────────────▶ │ LONG_PRESS_START  │
 * └─────────────────────┘          └───────────────────┘              └───────────────────┘
 *
 * T + DELAY => LONG_PRESS_DELAY + DELAY
 *
 * Not drawn are the side effects of each transition. The most important side
 * effect is the invocation of `onLongPress`. Only when the browser produces a
 * `click` event is `onPress` invoked.
 */

export class PressResponder {
  _touchActivatePosition = null as any
  _pressDelayTimeout: ReturnType<typeof setTimeout> | number | null = 0
  _selectionTerminated = false
  _isPointerTouch = false
  _longPressDelayTimeout: ReturnType<typeof setTimeout> | number | null = 0
  _longPressDispatched = false
  _pressOutDelayTimeout: ReturnType<typeof setTimeout> | number | null = 0
  _touchState: State = NOT_RESPONDER
  _config = null as any
  _eventHandlers: ReturnType<PressResponder['_createEventHandlers']> | null = null
  private removeKeyUp?: () => void
  private grant?: PressEvent
  private cancelledContact = false

  constructor(config: Config) {
    this.configure(config)
  }

  configure(config: Config) {
    if (config.disabled && this.grant) {
      // End feedback with the handlers that owned the contact. A later enable
      // must not revive the hold timer or its compatibility click.
      this.cancelledContact = true
      this._receiveSignal(RESPONDER_TERMINATED, this.grant)
    }
    this._config = config
  }
  /**
   * Resets any pending timers. This should be called on unmount.
   */

  reset() {
    this.removeKeyUp?.()
    this.grant = undefined
    this._touchState = NOT_RESPONDER
    this._cancelLongPressDelayTimeout()

    this._cancelPressDelayTimeout()

    this._cancelPressOutDelayTimeout()
  }
  /**
   * Returns a set of props to spread into the interactive element.
   */

  getEventHandlers() {
    if (this._eventHandlers == null) {
      this._eventHandlers = this._createEventHandlers()
    }

    return this._eventHandlers
  }

  _createEventHandlers() {
    const start = (event: PressEvent, shouldDelay?: boolean) => {
      if (this._config.disabled) return
      if (event.nativeEvent.key == null) this.removeKeyUp?.()
      event.persist()
      this.grant = event
      this.cancelledContact = false

      this._cancelPressOutDelayTimeout()

      this._longPressDispatched = false
      this._selectionTerminated = false
      this._touchState = NOT_RESPONDER
      this._isPointerTouch = event.nativeEvent.type === 'touchstart'

      this._receiveSignal(RESPONDER_GRANT, event)

      const delayPressStart = normalizeDelay(
        this._config.delayPressStart,
        0,
        DEFAULT_PRESS_DELAY_MS
      )

      if (shouldDelay !== false && delayPressStart > 0) {
        this._pressDelayTimeout = setTimeout(() => {
          this._receiveSignal(DELAY, event)
        }, delayPressStart)
      } else {
        this._receiveSignal(DELAY, event)
      }

      const delayLongPress = normalizeDelay(
        this._config.delayLongPress,
        10,
        DEFAULT_LONG_PRESS_DELAY_MS
      )
      this._longPressDelayTimeout = setTimeout(() => {
        this._handleLongPress(event)
      }, delayLongPress + delayPressStart)
    }

    const end = (event: PressEvent) => {
      this._receiveSignal(RESPONDER_RELEASE, event)
    }

    return {
      onStartShouldSetResponder: (
        event: Pick<
          React.SyntheticEvent<HTMLElement>,
          'currentTarget' | 'stopPropagation'
        >
      ) => {
        const disabled = this._config.disabled

        if (disabled && isButtonRole(event.currentTarget)) {
          event.stopPropagation()
        }

        if (disabled == null) {
          return true
        }

        return !disabled
      },
      onKeyDown: (event: KeyPress) => {
        const disabled = this._config.disabled
        const key = event.key
        const target = event.target

        if (
          disabled ||
          event.defaultPrevented ||
          event.repeat ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey ||
          event.shiftKey ||
          event.nativeEvent?.isComposing ||
          event.nativeEvent?.keyCode === 229 ||
          target !== event.currentTarget ||
          target.isContentEditable ||
          target.matches('input, textarea, select')
        )
          return
        if (isValidKeyPress(event)) {
          if (this._touchState === NOT_RESPONDER) {
            const owner = event.currentTarget ?? target
            const doc = owner.ownerDocument
            if (!doc) return
            const cancel = () => {
              if (this.grant) this._receiveSignal(RESPONDER_TERMINATED, this.grant)
            }
            const release = (native: KeyboardEvent) => {
              if (native.key !== key) {
                // Releasing a different activation key interrupts this
                // gesture. Ordinary modifier releases are unrelated.
                if (
                  native.key === 'Enter' ||
                  native.key === ' ' ||
                  native.key === 'Spacebar'
                )
                  cancel()
                return
              }
              if (
                native.target !== owner ||
                !owner.isConnected ||
                native.defaultPrevented
              ) {
                cancel()
                return
              }
              const pressed = keyboardPress(native, owner)
              end(pressed)
              if (!owner.matches('a[href],button,input,select,textarea')) {
                this._config.onPress?.(pressed)
              }
            }
            doc.addEventListener('keyup', release)
            owner.addEventListener('blur', cancel)
            doc.defaultView?.addEventListener('blur', cancel)
            this.removeKeyUp = () => {
              doc.removeEventListener('keyup', release)
              owner.removeEventListener('blur', cancel)
              doc.defaultView?.removeEventListener('blur', cancel)
              this.removeKeyUp = undefined
            }
            // Cancellation must already be installed if onPressStart moves focus.
            start(event, false)
          }

          const isSpacebarKey = key === ' ' || key === 'Spacebar'

          if (isSpacebarKey && !target.matches('button,input')) {
            // Prevent spacebar scrolling the window
            event.preventDefault()
          }

          event.stopPropagation()
        }
      },
      onResponderGrant: (event: PressEvent) => start(event),
      onResponderMove: (event: MoveEvent) => {
        if (!this.grant) return
        if (this._config.onPressMove != null) {
          this._config.onPressMove(event)
        }

        const touch = getTouchFromResponderEvent(event)

        if (this._touchActivatePosition != null) {
          const deltaX = this._touchActivatePosition.pageX - touch.pageX
          const deltaY = this._touchActivatePosition.pageY - touch.pageY

          if (Math.hypot(deltaX, deltaY) > 10) {
            this._cancelLongPressDelayTimeout()
          }
        }
      },
      onResponderRelease: (event: PressEvent) => end(event),
      onResponderTerminate: (event: PressEvent) => {
        if (event.nativeEvent.type === 'selectionchange') {
          this._selectionTerminated = true
        }

        this._receiveSignal(RESPONDER_TERMINATED, event)
      },
      onResponderTerminationRequest: (event: PressEvent): boolean => {
        const _this$_config = this._config
        const cancelable = _this$_config.cancelable
        const disabled = _this$_config.disabled
        const onLongPress = _this$_config.onLongPress // If `onLongPress` is provided, don't terminate on `contextmenu` as default
        // behavior will be prevented for non-mouse pointers.

        if (
          !disabled &&
          onLongPress != null &&
          this._isPointerTouch &&
          event.nativeEvent.type === 'contextmenu'
        ) {
          return false
        }

        if (cancelable == null) {
          return true
        }

        return cancelable
      },
      // NOTE: this diverges from react-native in 3 significant ways:
      // * The `onPress` callback is not connected to the responder system (the native
      //  `click` event must be used but is dispatched in many scenarios where no pointers
      //   are on the screen.) Therefore, it's possible for `onPress` to be called without
      //   `onPress{Start,End}` being called first.
      // * The `onPress` callback is only be called on the first ancestor of the native
      //   `click` target that is using the PressResponder.
      // * The event's `nativeEvent` is a `MouseEvent` not a `TouchEvent`.
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        const _this$_config2 = this._config
        const disabled = _this$_config2.disabled
        const onPress = _this$_config2.onPress

        if (!disabled) {
          // If long press dispatched, cancel default click behavior.
          // If the responder terminated because text was selected during the gesture,
          // cancel the default click behavior.
          event.stopPropagation()

          if (
            this._longPressDispatched ||
            this._selectionTerminated ||
            (this.cancelledContact && event.detail !== 0)
          ) {
            event.preventDefault()
          } else if (onPress != null && event.altKey === false) {
            onPress(event)
          }
        } else {
          if (isButtonRole(event.currentTarget)) {
            event.stopPropagation()
          }
        }
      },
      // If `onLongPress` is provided and a touch pointer is being used, prevent the
      // default context menu from opening.
      onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
        const _this$_config3 = this._config
        const disabled = _this$_config3.disabled
        const onLongPress = _this$_config3.onLongPress

        if (!disabled) {
          if (onLongPress != null && this._isPointerTouch && !event.defaultPrevented) {
            event.preventDefault()
            event.stopPropagation()
          }
        } else {
          if (isButtonRole(event.currentTarget)) {
            event.stopPropagation()
          }
        }
      },
    }
  }
  /**
   * Receives a state machine signal, performs side effects of the transition
   * and stores the new state. Validates the transition as well.
   */

  _receiveSignal(signal: Signal, event: PressEvent) {
    const prevState = this._touchState
    let nextState: State | null = null

    if (Transitions[prevState] != null) {
      nextState = Transitions[prevState][signal]
    }

    if (this._touchState === NOT_RESPONDER && isTerminalSignal(signal)) {
      return
    }

    if (nextState == null || nextState === ERROR) {
      if (process.env.NODE_ENV !== 'production') {
        console.error(
          `PressResponder: Invalid signal ${signal} for state ${prevState} on responder`
        )
      }
    } else if (prevState !== nextState) {
      this._performTransitionSideEffects(prevState, nextState, signal, event)

      this._touchState = nextState
    }
  }
  /**
   * Performs a transition between touchable states and identify any activations
   * or deactivations (and callback invocations).
   */

  _performTransitionSideEffects(
    prevState: State,
    nextState: State,
    signal: Signal,
    event: PressEvent
  ) {
    if (isTerminalSignal(signal)) {
      this.grant = undefined
      this.removeKeyUp?.()
      // Pressable suppression of contextmenu on windows.
      // On Windows, the contextmenu is displayed after pointerup.
      // https://github.com/necolas/react-native-web/issues/2296
      setTimeout(() => {
        this._isPointerTouch = false
      }, 0)
      this._touchActivatePosition = null

      this._cancelLongPressDelayTimeout()
    }

    if (isPressStartSignal(prevState) && signal === LONG_PRESS_DETECTED) {
      const onLongPress = this._config.onLongPress // Long press is not supported for keyboards because 'click' can be dispatched
      // immediately (and multiple times) after 'keydown'.

      if (onLongPress != null && event.nativeEvent.key == null) {
        onLongPress(event)
        this._longPressDispatched = true
      }
    }

    const isPrevActive = isActiveSignal(prevState)
    const isNextActive = isActiveSignal(nextState)

    if (!isPrevActive && isNextActive) {
      this._activate(event)
    } else if (isPrevActive && !isNextActive) {
      this._deactivate(event)
    }

    if (isPressStartSignal(prevState) && signal === RESPONDER_RELEASE) {
      const _this$_config4 = this._config
      const _onLongPress = _this$_config4.onLongPress
      const onPress = _this$_config4.onPress

      if (onPress != null) {
        const isPressCanceledByLongPress =
          _onLongPress != null && prevState === RESPONDER_ACTIVE_LONG_PRESS_START

        if (!isPressCanceledByLongPress) {
          // If we never activated (due to delays), activate and deactivate now.
          if (!(isNextActive || isPrevActive)) {
            this._activate(event)

            this._deactivate(event)
          }
        }
      }
    }

    this._cancelPressDelayTimeout()
  }

  _activate(event: PressEvent) {
    const _this$_config5 = this._config
    const onPressChange = _this$_config5.onPressChange
    const onPressStart = _this$_config5.onPressStart
    const touch = getTouchFromResponderEvent(event)
    this._touchActivatePosition = {
      pageX: touch.pageX,
      pageY: touch.pageY,
    }

    if (onPressStart != null) {
      onPressStart(event)
    }

    if (onPressChange != null) {
      onPressChange(true)
    }
  }

  _deactivate(event: PressEvent) {
    const _this$_config6 = this._config
    const onPressChange = _this$_config6.onPressChange
    const onPressEnd = _this$_config6.onPressEnd

    function end() {
      if (onPressEnd != null) {
        onPressEnd(event)
      }

      if (onPressChange != null) {
        onPressChange(false)
      }
    }

    const delayPressEnd = normalizeDelay(this._config.delayPressEnd)

    if (delayPressEnd > 0) {
      this._pressOutDelayTimeout = setTimeout(() => {
        end()
      }, delayPressEnd)
    } else {
      end()
    }
  }

  _handleLongPress(event: PressEvent) {
    if (
      this._touchState === RESPONDER_ACTIVE_PRESS_START ||
      this._touchState === RESPONDER_ACTIVE_LONG_PRESS_START
    ) {
      this._receiveSignal(LONG_PRESS_DETECTED, event)
    }
  }

  _cancelLongPressDelayTimeout() {
    if (this._longPressDelayTimeout != null) {
      clearTimeout(this._longPressDelayTimeout)
      this._longPressDelayTimeout = null
    }
  }

  _cancelPressDelayTimeout() {
    if (this._pressDelayTimeout != null) {
      clearTimeout(this._pressDelayTimeout)
      this._pressDelayTimeout = null
    }
  }

  _cancelPressOutDelayTimeout() {
    if (this._pressOutDelayTimeout != null) {
      clearTimeout(this._pressOutDelayTimeout)
      this._pressOutDelayTimeout = null
    }
  }
}

function normalizeDelay(
  delay: number | null | undefined,
  min?: number,
  fallback?: number
) {
  if (min === void 0) {
    min = 0
  }

  if (fallback === void 0) {
    fallback = 0
  }

  return Math.max(min, delay !== null && delay !== void 0 ? delay : fallback)
}

function getTouchFromResponderEvent(event: MoveEvent): Point
function getTouchFromResponderEvent(event: PressEvent): Partial<Point>
function getTouchFromResponderEvent(event: PressEvent) {
  const _event$nativeEvent = event.nativeEvent
  const changedTouches = _event$nativeEvent.changedTouches
  const touches = _event$nativeEvent.touches

  if (touches != null && touches.length > 0) {
    return touches[0]
  }

  if (changedTouches != null && changedTouches.length > 0) {
    return changedTouches[0]
  }

  return event.nativeEvent
}
