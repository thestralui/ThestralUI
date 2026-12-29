import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { resolveNativeRadii } from '../../../styling/nativeRadii'
import { styled } from '../../../styling/styled'
import { useComposedRefs } from '../../../runtime/refs'
import { useEvent } from '../../../runtime/event'
import { View } from '../../../styling/types/native-view'
import { getTokenValue } from '../../../styling/config'
import { type Token } from '../../../styling/types/types'
import type { GetProps, ThestralUIElement } from '../../../styling/types/types'
import type { RefProp } from '../../../runtime/refs/compose-refs'
import { useDirection } from '../../../hooks/use-direction'
import { type ComponentType, useState, useLayoutEffect, useRef } from 'react'
import {
  I18nManager,
  StyleSheet,
  type View as NativeView,
  type ViewProps,
  type ViewStyle,
} from '../../../styling/ports/native-host'
import { nativeGlassLayout } from '../../../hooks/native-appearance'
import type { GlassProps } from './glass.types'

type Size = { width: number; height: number }
type NativeBounds = { offsetWidth?: number; offsetHeight?: number }
type MaterialProps = GetProps<typeof View> &
  RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint']
    solidColor?: GlassProps['surface']
    opaqueTint?: string
    glassEffectStyle?: GlassProps['glassStyle']
    isInteractive?: boolean
    nativePressFeedback?: boolean
    tint?: string
    blurMethod?: string
    blurOverlay?: GlassProps['tint']
    blurTarget?: { current: NativeView }
    intensity?: number
    minimumTitleInset?: number
    renderInsetTitle?: (
      padding: React.ComponentProps<typeof View>['style']
    ) => React.ReactNode
  }

const pendingRefits = new Set<() => void>()
let refitFrame: number | undefined

function scheduleRefit(refit: () => void) {
  pendingRefits.add(refit)
  refitFrame ??= renderer.requestFrame(() => {
    refitFrame = undefined
    const batch = Array.from(pendingRefits)
    pendingRefits.clear()
    for (const update of batch) update()
  })
}

function cancelRefit(refit: () => void) {
  pendingRefits.delete(refit)
  if (!pendingRefits.size && refitFrame !== undefined) {
    renderer.cancelFrame(refitFrame)
    refitFrame = undefined
  }
}

type MaterialFrame = ReturnType<
  typeof styled<
    ComponentType<MaterialProps>,
    { ownsNativeRadius: true; ownsNativePress?: string; inlineProps: Set<string> },
    {}
  >
>

export function materialFrame(
  Host: ComponentType<any>,
  inlineProps: string[],
  trackSquare = false,
  liquid = false,
  defaultOverflow?: 'visible' | 'hidden',
  bridgeCorners = false
): MaterialFrame {
  // Expo BlurView only exposes its inner effect. Its outer frame may acquire a radius later.
  function Surface({
    style,
    children,
    onLayout,
    ref,
    minimumTitleInset,
    renderInsetTitle,
    ...props
  }: MaterialProps) {
    const [size, setSize] = useState<Size>()
    const measured = useRef<Size>(undefined)
    const connected = useRef(false)
    const host = useRef<ThestralUIElement>(null)
    const composedRef = useComposedRefs(host, ref)
    const nativeStyle = StyleSheet.flatten(style as ViewProps['style']) ?? {}
    const direction =
      nativeStyle.direction === 'inherit' ? undefined : nativeStyle.direction
    const rtl = useDirection(direction, I18nManager.isRTL ? 'rtl' : 'ltr') === 'rtl'
    const { frame, corners, needsBounds, needsRefit } = resolveNativeRadii(
      nativeStyle,
      size,
      rtl
    )
    // The style compiler has expanded shorthands here. Clamp the actual edges
    // independently so a larger authored inset survives, including in RTL.
    const titlePadding =
      minimumTitleInset == null
        ? undefined
        : buttonPadding(nativeStyle, minimumTitleInset)
    const refitLatest = useEvent(() => {
      const bounds = measured.current
      if (bounds && needsRefit(bounds.width, bounds.height)) setSize(bounds)
    })
    const rememberSize = useEvent((width: number, height: number, immediate = false) => {
      const last = measured.current
      if (last?.width !== width || last.height !== height)
        measured.current = { width, height }
      if (!needsRefit(width, height)) return
      if (!last || immediate) setSize(measured.current)
      else scheduleRefit(refitLatest)
    })
    useLayoutEffect(() => {
      connected.current = true
      if (needsBounds) {
        const instance = host.current as
          | (NativeBounds & { getNativeRef?(): NativeBounds | null })
          | null
        const node = instance?.getNativeRef?.() ?? instance
        // Fabric supplies untransformed layout bounds before paint, including for an inset GlassView.
        const width = node?.offsetWidth
        const height = node?.offsetHeight
        if (typeof width === 'number' && typeof height === 'number') {
          rememberSize(width, height, true)
        } else {
          refitLatest()
        }
      }
      return () => {
        connected.current = false
        cancelRefit(refitLatest)
      }
    }, [needsBounds, rememberSize, refitLatest])
    // A new radius can make an earlier resize relevant even when that resize needed no render.
    useLayoutEffect(() => {
      if (size !== measured.current && !pendingRefits.has(refitLatest)) refitLatest()
    })
    const measure: NonNullable<typeof onLayout> = (event) => {
      if (!connected.current) return
      const { width, height } = event.nativeEvent.layout
      rememberSize(width, height)
      onLayout?.(event)
    }

    return (
      <Host
        {...props}
        {...(bridgeCorners && {
          materialCorners:
            needsBounds ||
            nativeStyle.borderRadius != null ||
            nativeStyle.borderTopLeftRadius != null ||
            nativeStyle.borderTopRightRadius != null ||
            nativeStyle.borderBottomRightRadius != null ||
            nativeStyle.borderBottomLeftRadius != null
              ? [
                  corners.borderTopLeftRadius,
                  corners.borderTopRightRadius,
                  corners.borderBottomRightRadius,
                  corners.borderBottomLeftRadius,
                ].map((value) =>
                  typeof value === 'number' && Number.isFinite(value)
                    ? Math.max(0, value)
                    : 0
                )
              : undefined,
        })}
        ref={composedRef}
        onLayout={needsBounds || trackSquare || onLayout ? measure : undefined}
        style={[
          liquid ? nativeGlassLayout(frame) : frame,
          // Resolve the authored padding once. A compact titled material
          // wraps its own label inside the larger native action.
          renderInsetTitle && titlePadding
            ? Object.fromEntries(Object.keys(titlePadding).map((side) => [side, 0]))
            : titlePadding,
          corners,
          // UIKit clips the content to its glass corner configuration. Clipping
          // the host as well cuts away the effect's exterior shadow.
          {
            overflow: defaultOverflow
              ? (nativeStyle.overflow ?? defaultOverflow)
              : liquid
                ? 'visible'
                : 'hidden',
          },
        ]}
      >
        {renderInsetTitle
          ? renderInsetTitle(titlePadding as React.ComponentProps<typeof View>['style'])
          : children}
      </Host>
    )
  }
  const Frame = styled(
    View as ComponentType<MaterialProps>,
    { displayName: 'Glass' },
    {
      ownsNativeRadius: true,
      ...(liquid && { ownsNativePress: 'nativePressFeedback' }),
      inlineProps: new Set([...inlineProps, 'minimumTitleInset', 'renderInsetTitle']),
    }
  )
  // The material, radius and native press behavior all belong to this
  // surface. Keep the render slot internal even for animated frames.
  return createStyledHOC(
    Frame,
    (props, ref) => (
      <Frame {...props} ref={ref as React.Ref<ThestralUIElement>} render={<Surface />} />
    ),
    { disableTheme: true }
  )
}

function resolveInset(value: unknown, minimum?: number) {
  const points =
    typeof value === 'string' ? getTokenValue(value as Token, 'space') : value
  if (typeof points === 'number' && Number.isFinite(points))
    return Math.max(minimum ?? 0, points)
}

function buttonPadding(style: ViewStyle, minimum: number) {
  const inset = (value: ViewStyle['padding']) =>
    resolveInset(value, minimum) ?? value ?? minimum
  const horizontal = style.paddingHorizontal ?? style.paddingInline ?? style.padding
  return {
    paddingLeft: inset(style.paddingLeft ?? horizontal),
    paddingRight: inset(style.paddingRight ?? horizontal),
    ...(style.paddingStart != null && { paddingStart: inset(style.paddingStart) }),
    ...(style.paddingEnd != null && { paddingEnd: inset(style.paddingEnd) }),
    ...(style.paddingInlineStart != null && {
      paddingInlineStart: inset(style.paddingInlineStart),
    }),
    ...(style.paddingInlineEnd != null && {
      paddingInlineEnd: inset(style.paddingInlineEnd),
    }),
  }
}
