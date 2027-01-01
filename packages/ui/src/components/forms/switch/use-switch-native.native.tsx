import { ControlInput } from '../../../styling/controlInput'
import { contrastingColor } from '../../../styling/nativeContrast'
import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { View } from '../../../styling/types/native-view'
import { useComposedRefs } from '../../../runtime/refs'
import { useEvent } from '../../../runtime/event'
import { stylePropsView } from '../../../styling/helpers'
import { getVariableValue } from '../../../styling/createVariable'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'
import { useDirection } from '../../../hooks/use-direction'
import * as React from 'react'
import {
  findNodeHandle,
  processColor,
  StyleSheet,
  Switch as NativeSwitch,
} from '../../../styling/ports/native-host'
import type {
  ColorValue,
  LayoutRectangle,
  SwitchChangeEvent,
  ViewProps,
  ViewStyle,
} from '../../../styling/types/native'
import type { UseSwitchNativeProps } from './switch.types'

// The Material bridge and label activations supply a value without an RN
// Switch event. Give each dispatch its own event and cancellation state.
function changeEvent(target: number, value: boolean): SwitchChangeEvent {
  let prevented = false
  let stopped = false
  return {
    nativeEvent: { target, value },
    target,
    currentTarget: target,
    timeStamp: Date.now(),
    type: 'change',
    dispatchConfig: { registrationName: 'onChange' },
    eventPhase: 2,
    bubbles: false,
    cancelable: true,
    isTrusted: false,
    get defaultPrevented() {
      return prevented
    },
    preventDefault() {
      prevented = true
    },
    isDefaultPrevented: () => prevented,
    stopPropagation() {
      stopped = true
    },
    isPropagationStopped: () => stopped,
    persist() {},
  }
}

function iosThumbColor(track?: ColorValue, backing?: ColorValue): ColorValue | undefined {
  if (track == null) return
  const color = processColor(getVariableValue(track))
  if (typeof color === 'number' && color >>> 24 === 255) return contrastingColor(color)
  const surface = processColor(getVariableValue(backing))
  if (typeof color === 'number' && typeof surface === 'number')
    return contrastingColor(color, surface)

  // Dynamic colors follow UIKit even on appearance changes that don't
  // re-render React. Leave unresolved system colors to UIKit.
  function variant(value: unknown, key: string, scheme: string) {
    if (typeof value === 'number') return value
    if (!value || typeof value !== 'object' || !('dynamic' in value)) return
    const variants = value.dynamic as Record<string, unknown>
    const resolved = variants[key] ?? variants[scheme]
    if (typeof resolved === 'number') return resolved
  }
  const dynamic: Record<string, string> = {}
  for (const key of ['light', 'dark', 'highContrastLight', 'highContrastDark']) {
    const dark = /dark/i.test(key)
    const scheme = dark ? 'dark' : 'light'
    const fill = variant(color, key, scheme)
    if (fill != null) {
      const base = variant(surface, key, scheme) ?? (dark ? 0 : 0xffffff)
      dynamic[key] = contrastingColor(fill, base)
    }
  }
  if (dynamic.light && dynamic.dark) return { dynamic } as unknown as ColorValue
}

function materialSwitchColors({
  thumbColor,
  trackColor,
}: NonNullable<UseSwitchNativeProps['nativeProps']>) {
  if (thumbColor == null && trackColor == null) return
  const resources: Record<string, string[]> = {}
  function resolve(key: string, value: typeof thumbColor) {
    if (value == null) return
    const color: unknown = processColor(getVariableValue(value))
    if (typeof color === 'number') return color | 0
    if (
      color &&
      typeof color === 'object' &&
      'resource_paths' in color &&
      Array.isArray(color.resource_paths)
    )
      resources[key] = color.resource_paths
  }
  const thumb = resolve('thumb', thumbColor)
  const checked = resolve('true', trackColor?.true)
  const unchecked = resolve('false', trackColor?.false)
  return {
    ...(thumb != null && { thumbColor: thumb }),
    ...((checked != null || unchecked != null) && {
      trackColor: {
        ...(checked != null && { true: checked }),
        ...(unchecked != null && { false: unchecked }),
      },
    }),
    ...(Object.keys(resources).length > 0 && { switchColorResources: resources }),
  }
}

function nativePointerEvents(value: unknown): ViewProps['pointerEvents'] {
  if (
    value === 'none' ||
    value === 'box-none' ||
    value === 'box-only' ||
    value === 'auto'
  )
    return value
}

function hostAttributes(props: object) {
  const host: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(props)) {
    if (
      /^(accessibility|aria-|importantForAccessibility|accessible$|role$|focusable$|tabIndex$|nextFocus|nativeID$|on(Accessibility|MagicTap|Focus|Blur|Responder|StartShouldSetResponder|MoveShouldSetResponder|Touch|Pointer))/.test(
        name
      )
    )
      host[name] = value
  }
  return host as ViewProps
}

/**
 * native version - handles registerFocusable and renders NativeSwitch when appropriate
 */
export function useSwitchNative(
  props: UseSwitchNativeProps & {
    direction?: 'rtl' | 'ltr'
    ref?: React.Ref<React.ComponentRef<typeof NativeSwitch>>
  }
): React.ReactNode | null {
  const { id, native, nativeProps, checked, setChecked } = props
  const renderNative = shouldRenderNativePlatform(native)
  const disabled = !!(
    props.disabled ||
    (renderNative &&
      (nativeProps?.disabled ||
        nativeProps?.accessibilityState?.disabled ||
        nativeProps?.['aria-disabled'] === true))
  )
  const [frame, setFrame] = React.useState<LayoutRectangle>()
  const [origin, setOrigin] = React.useState({ x: 0, y: 0 })
  const switchRef = React.useRef<React.ComponentRef<typeof NativeSwitch>>(null)

  const composedRef = useComposedRefs(switchRef, props.ref)

  const activate = useEvent((next: boolean) => {
    if (disabled) return
    if (nativeProps?.onChange) {
      const target = findNodeHandle(switchRef.current)
      if (target != null) nativeProps.onChange(changeEvent(target, next))
    }
    setChecked(next)
    nativeProps?.onValueChange?.(next)
  })
  const activateLabel = useEvent(() => {
    if (renderNative) activate(!checked)
    else setChecked((value) => !value)
  })

  const registerFocusable = useRegisterFocusable()
  React.useEffect(() => {
    if (!id) return
    if (!disabled && renderNative && !switchRef.current) return

    const control = {
      disabled,
      activate: activateLabel,
      focus: () => switchRef.current?.focus?.(),
    }
    return registerFocusable(id, control)
  }, [registerFocusable, id, disabled, renderNative, activateLabel])

  if (renderNative === 'android' || renderNative === 'ios') {
    const root = props.rootProps
    const layoutStyle: Record<string, unknown> = {}
    for (const [name, value] of Object.entries(root ?? {})) {
      if (name in stylePropsView && name !== 'pointerEvents')
        layoutStyle[name] = getVariableValue(value)
    }
    const { hitSlop, onLayout, ...switchProps } = {
      ...hostAttributes(root ?? {}),
      pointerEvents: nativePointerEvents(root?.pointerEvents),
      ...nativeProps,
      style: [layoutStyle, root?.style, nativeProps?.style] as ViewStyle[],
      disabled,
      value: checked,
      onValueChange(next: boolean) {
        if (disabled) return
        setChecked(next)
        nativeProps?.onValueChange?.(next)
      },
    }
    if (resolveControl('Switch').kind !== 'native') return null
    const android = renderNative === 'android'
    const labelledBy =
      switchProps['aria-labelledby'] ?? switchProps.accessibilityLabelledBy
    // The RN Android switch is a different shape. Keep the same Material
    // control when a caller adds, changes or removes colors.
    const systemToggle =
      android ||
      (!props.hasNativeOverrides &&
        !labelledBy &&
        getNativeCapabilities().modules.ThestralGlass?.alignedSwitch === true)
    const colors = android ? materialSwitchColors(switchProps) : undefined
    const measure: NonNullable<typeof onLayout> = (event) => {
      setFrame(event.nativeEvent.layout)
      onLayout?.(event)
    }
    const { transform, transformOrigin, pointerEvents, backgroundColor } =
      StyleSheet.flatten(switchProps.style) ?? {}
    const events = switchProps.pointerEvents ?? pointerEvents
    const acceptsTouches = events !== 'none' && events !== 'box-none'
    return (
      <>
        {frame && acceptsTouches && !disabled && (!systemToggle || hitSlop != null) && (
          <View
            position="absolute"
            left={0}
            top={0}
            style={{
              transformOrigin,
              transform: [
                { translateX: frame.x - origin.x },
                { translateY: frame.y - origin.y },
                ...(Array.isArray(transform) ? transform : []),
              ],
            }}
            width={frame.width}
            height={frame.height}
            hitSlop={hitSlop}
            accessible={false}
            importantForAccessibility="no"
            onLayout={(event) => {
              // Yoga's absolute origin includes the parent border and can start
              // on the right in RTL. Translate between measured coordinates.
              const { x, y } = event.nativeEvent.layout
              if (origin.x !== x || origin.y !== y) setOrigin({ x, y })
            }}
            onPress={() => activate(!switchProps.value)}
          />
        )}
        {systemToggle ? (
          <ControlInput
            component="Switch"
            {...colors}
            direction={props.direction}
            hostProps={{ nativeID: id, ...hostAttributes(switchProps) }}
            pointerEvents={switchProps.pointerEvents}
            ref={composedRef}
            disabled={disabled}
            value={!!switchProps.value}
            onLayout={hitSlop ? measure : onLayout}
            labelledBy={Array.isArray(labelledBy) ? labelledBy[0] : labelledBy}
            label={switchProps['aria-label'] ?? switchProps.accessibilityLabel}
            testID={switchProps.testID}
            style={switchProps.style}
            onChange={(value) => activate(value === true || value === 'true')}
          />
        ) : (
          <NativeSwitch
            ref={composedRef}
            {...switchProps}
            // Glass replaces a thumb tint applied during initial mounting.
            // The existing layout measurement lets Fabric set it afterwards.
            thumbColor={
              !frame && getNativeCapabilities().liquidGlassActive
                ? undefined
                : (switchProps.thumbColor ??
                  iosThumbColor(
                    switchProps.trackColor?.[checked ? 'true' : 'false'],
                    switchProps.ios_backgroundColor ?? backgroundColor
                  ))
            }
            onLayout={measure}
            // RN forces flex-start to prevent a stretched UISwitch. Once UIKit
            // has measured the control, its intrinsic bounds let the parent
            // position it normally without expanding its touch target.
            style={[
              frame && { alignSelf: 'auto', width: frame.width, height: frame.height },
              switchProps.style,
            ]}
          />
        )}
      </>
    )
  }

  return null
}

export function useThumbDirection(direction: 'ltr' | 'rtl' | undefined) {
  // Yoga positions the thumb at the device's leading edge without an override.
  return { rtl: useDirection(direction) === 'rtl', trackRef: undefined }
}
