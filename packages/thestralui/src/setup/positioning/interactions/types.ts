import type { RefObject } from 'react'
import type { Delay } from '@thestralui/ui/runtime/overlay/interaction-types'

export type { FloatingEvents } from '@thestralui/ui/runtime/overlay/createFloatingEvents'
export type {
  Delay,
  ElementProps,
  FloatingInteractionContext,
  OpenChangeReason,
  UseRoleProps,
} from '@thestralui/ui/runtime/overlay/interaction-types'

export interface UseHoverProps {
  enabled?: boolean
  delay?: Delay
  restMs?: number
  move?: boolean
  handleClose?: HandleCloseFn | null
  mouseOnly?: boolean
}

// called once on mouseleave with the leave position, returns a handler
// that runs on each subsequent document mousemove event. the returned
// handler has the original leave x/y baked into its closure so the
// polygon anchor stays fixed.
export type HandleCloseFn = {
  (context: {
    x: number
    y: number
    placement: string
    elements: {
      reference: Element
      floating: HTMLElement
      domReference: Element
    }
    onClose: () => void
    tree?: any
    leave?: boolean
  }): (event: MouseEvent) => void
  __options?: SafePolygonOptions
}

export interface SafePolygonOptions {
  requireIntent?: boolean
  buffer?: number
  blockPointerEvents?: boolean
  /** render the safe polygon on screen for debugging */
  __debug?: boolean
}

export interface UseFocusProps {
  enabled?: boolean
  visibleOnly?: boolean
}

export interface UseClickProps {
  enabled?: boolean
  event?: 'click' | 'mousedown'
  toggle?: boolean
  ignoreMouse?: boolean
  keyboardHandlers?: boolean
  stickIfOpen?: boolean
}

export interface UseListNavigationProps {
  listRef: RefObject<Array<HTMLElement | null>>
  activeIndex: number | null
  selectedIndex?: number | null
  onNavigate?: (index: number | null) => void
  enabled?: boolean
  loop?: boolean
  nested?: boolean
  rtl?: boolean
  virtual?: boolean
  focusItemOnOpen?: boolean | 'auto'
  focusItemOnHover?: boolean
  openOnArrowKeyDown?: boolean
  scrollItemIntoView?: boolean | ScrollIntoViewOptions
  allowEscape?: boolean
  orientation?: 'vertical' | 'horizontal' | 'both'
  disabledIndices?: Array<number> | ((index: number) => boolean)
  cols?: number
}

export interface UseTypeaheadProps {
  listRef: RefObject<Array<string | null>>
  activeIndex: number | null
  selectedIndex?: number | null
  onMatch?: (index: number) => void
  onTypingChange?: (isTyping: boolean) => void
  enabled?: boolean
  findMatch?:
    | null
    | ((list: Array<string | null>, typedString: string) => string | null | undefined)
  resetMs?: number
  ignoreKeys?: string[]
}

export interface UseInnerOffsetProps {
  enabled?: boolean
  onChange: (offset: number | ((prev: number) => number)) => void
  overflowRef: RefObject<any>
  scrollRef?: RefObject<HTMLElement | null>
}
