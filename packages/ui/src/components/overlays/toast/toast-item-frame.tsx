/**
 * Structural (unstyled) frames for toast items — the behavior-first primitives.
 * Shared across web and native — imported by ToastComposable.
 *
 * These keep ONLY the structural allowlist (layout, hit targets, positioning,
 * cursor/userSelect, native `render:'button'`). The v2-look skin (background,
 * border, radius, padding, shadow, hover/press/focus color styling, text color)
 * lives in the thestralui skin (toast.skin.tsx), which is
 * also the shadcn registry source.
 */

import { CloseMark } from '../../media/icon/control-symbol'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { nativeControlTarget } from '../../native-control-target'
import { XStack, YStack } from '../../layout/stack'

/* -------------------------------------------------------------------------------------------------
 * ToastPositionWrapper - handles absolute positioning and stacking animations
 * On web: uses ThestralUI transition plus enter/exit clauses
 * On native: replaced by Animated.View with useAnimatedStyle
 * -----------------------------------------------------------------------------------------------*/

export const ToastPositionWrapper = styled(YStack, {
  displayName: 'ToastPositionWrapper',
  pointerEvents: 'auto',
  position: 'absolute',
  left: 0,
  right: 0,
  opacity: 1,
  scale: 1,
  y: 0,
  x: 0,
})

/* -------------------------------------------------------------------------------------------------
 * ToastItemFrame - structural frame for the toast card (the visual skin lives in
 * the thestralui Toast skin).
 * -----------------------------------------------------------------------------------------------*/

export const ToastItemFrame = styled(YStack, {
  displayName: 'ToastItem',
  userSelect: 'none',
  cursor: 'default',
  tabIndex: 0,
})

/* -------------------------------------------------------------------------------------------------
 * ToastCloseFrame - structural button (layout + hit target only).
 * -----------------------------------------------------------------------------------------------*/

export const ToastCloseFrame = styled(XStack, {
  displayName: 'ToastClose',
  render: 'button',
  ...(isWeb && { type: 'button' }),
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  minWidth: 24,
  minHeight: 24,
  ...nativeControlTarget.minimumFrame,
})

/* -------------------------------------------------------------------------------------------------
 * ToastActionFrame - structural button for action/cancel buttons with text.
 * -----------------------------------------------------------------------------------------------*/

export const ToastActionFrame = styled(XStack, {
  displayName: 'ToastAction',
  render: 'button',
  ...(isWeb && { type: 'button' }),
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  minHeight: 24,
  ...nativeControlTarget.minimumFrame,
  maxWidth: '100%',
})

/* -------------------------------------------------------------------------------------------------
 * DefaultCloseIcon - dependency-free glyph (inherits color; the skin sets it).
 * -----------------------------------------------------------------------------------------------*/

export const DefaultCloseIcon = () => <CloseMark />
