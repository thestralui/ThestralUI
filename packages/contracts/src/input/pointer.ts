// Styling binds press events through web, native or gesture-handler and can subscribe to renderer hover.
export interface PlatformDriverPseudoState {
  hovered: boolean
  pressed: boolean
}

export interface PlatformDriver {
  pseudo?: {
    subscribe(
      hostInstance: unknown,
      listener: (state: PlatformDriverPseudoState) => void
    ): () => void
  }
}

export interface PressEvent {
  pageX: number
  pageY: number
  pointerId?: number
  preventDefault(): void
  stopPropagation(): void
}

export interface PressGestureConfig {
  debugName?: string | null
  onPressIn?(event: PressEvent): void
  onPressOut?(event: PressEvent): void
  onPress?(event: PressEvent): void
  onLongPress?(event: PressEvent): void
  delayLongPress?: number
  hitSlop?: number | Partial<Record<'top' | 'bottom' | 'left' | 'right', number>> | null
}

export interface PointerInput extends PlatformDriver {
  usePressEvents(
    events: PressGestureConfig | null,
    viewProps: Record<string, unknown>,
    enabled?: boolean
  ): void
}
