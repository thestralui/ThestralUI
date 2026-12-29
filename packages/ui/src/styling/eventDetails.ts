export type ThestralUIChangeReason =
  | 'trigger-press'
  | 'trigger-hover'
  | 'trigger-focus'
  | 'context-menu'
  | 'long-press'
  | 'item-press'
  | 'item-hover'
  | 'sibling-open'
  | 'close-press'
  | 'backdrop-press'
  | 'outside-press'
  | 'focus-out'
  | 'escape-key'
  | 'keyboard'
  | 'input-change'
  | 'native-change'
  | 'list-navigation'
  | 'drag'
  | 'track-press'
  | 'pointer'
  | 'sheet-drag'
  | 'sheet-snap'
  | 'swipe'
  | 'timeout'
  | 'scroll'
  | 'submit'
  | 'image-load'
  | 'image-error'
  | 'animation-finish'
  | 'native-dismiss'
  | 'native-back'
  | 'adapt-morph'
  | 'imperative-action'
  | 'initial'

export type ThestralUIEventDetails<
  Reason extends ThestralUIChangeReason = ThestralUIChangeReason,
  NativeEvent = unknown,
  Extra extends object = {},
> = {
  reason: Reason
  event: NativeEvent | undefined
  trigger: unknown | undefined
} & Extra

export type ThestralUIChangeEventDetails<
  Reason extends ThestralUIChangeReason = ThestralUIChangeReason,
  NativeEvent = unknown,
  Extra extends object = {},
> = ThestralUIEventDetails<Reason, NativeEvent, Extra> & {
  cancel(): void
  readonly isCanceled: boolean
}

export function createChangeEventDetails<
  Reason extends ThestralUIChangeReason,
  NativeEvent = unknown,
  Extra extends object = {},
>(
  reason: Reason,
  event?: NativeEvent,
  trigger?: unknown,
  extra?: Extra
): ThestralUIChangeEventDetails<Reason, NativeEvent, Extra> {
  let isCanceled = false

  return {
    ...extra,
    reason,
    event,
    trigger,
    // cancel vetoes the ThestralUI state change only. it never touches the native
    // event: a details object is often created from a shared document-level
    // event (outside pointerdown), where preventDefault would break unrelated
    // interactions (e.g. the trigger press that opens a Select). callers that
    // also want the native default canceled call details.event.preventDefault()
    cancel() {
      isCanceled = true
    },
    get isCanceled() {
      return isCanceled
    },
  } as ThestralUIChangeEventDetails<Reason, NativeEvent, Extra>
}
