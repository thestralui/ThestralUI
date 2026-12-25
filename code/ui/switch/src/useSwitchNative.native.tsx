import {
  ControlInput,
  getNativeCapabilities,
  shouldRenderNativePlatform,
  View,
  useComposedRefs,
  useEvent,
  resolveControl,
} from '@thestralui/core'
import { registerFocusable } from '@thestralui/focusable'
import * as React from 'react'
import { findNodeHandle, Switch as NativeSwitch } from 'react-native'
import type { LayoutRectangle, SwitchChangeEvent } from '@thestralui/react-native-types'
import type { UseSwitchNativeProps } from './types'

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

/**
 * native version - handles registerFocusable and renders NativeSwitch when appropriate
 */
export function useSwitchNative(
  props: UseSwitchNativeProps & {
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

  React.useEffect(() => {
    if (!id) return
    if (disabled) return

    return registerFocusable(id, {
      focusAndSelect: activateLabel,
      focus: () => {},
    })
  }, [id, disabled, activateLabel])

  if (renderNative === 'android' || renderNative === 'ios') {
    const { hitSlop, onLayout, ...switchProps } = {
      ...nativeProps,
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
    // Fabric adds two points to UISwitch's measured width and pins the
    // switch to the leading edge. Let UIKit center the alignment rectangle.
    // Keep RN for its custom colors, linked labels and native prop extensions.
    const systemToggle =
      android ||
      (!props.hasNativeOverrides &&
        !labelledBy &&
        getNativeCapabilities().modules.ThestralGlass?.alignedSwitch === true)
    if (
      android &&
      process.env.NODE_ENV !== 'production' &&
      (switchProps.thumbColor != null ||
        switchProps.trackColor != null ||
        switchProps.ios_backgroundColor != null)
    ) {
      console.warn(
        '[ThestralUI] Native Switch on Android uses Material track and thumb colors. Use the styled switch for custom colors.'
      )
    }
    const measure: NonNullable<typeof onLayout> = (event) => {
      setFrame(event.nativeEvent.layout)
      onLayout?.(event)
    }
    return (
      <>
        {frame && !disabled && (!systemToggle || hitSlop != null) && (
          <View
            position="absolute"
            left={0}
            top={0}
            x={frame.x - origin.x}
            y={frame.y - origin.y}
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
            key={id}
            component="Switch"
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
  return { rtl: direction === 'rtl', trackRef: undefined }
}
