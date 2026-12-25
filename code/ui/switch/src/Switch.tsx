import { guardDrawnControl } from '@thestralui/core'
import type { GetProps } from '@thestralui/core'
import {
  composeEventHandlers,
  createStyledHOC,
  getVariableValue,
  isWeb,
  shouldRenderNativePlatform,
  styled,
  type ThemeProps,
  View,
  withStaticProperties,
} from '@thestralui/core'
import { useSwitch } from '@thestralui/switch-headless'
import { useControllableState } from '@thestralui/use-controllable-state'
import { useDirection } from '@thestralui/use-direction'
import * as React from 'react'
import type { LayoutChangeEvent } from '@thestralui/react-native-types'
import { SwitchStyledContext } from './StyledContext'
import type {
  SwitchComponent as SwitchFrameComponent,
  SwitchProps,
  SwitchExtraProps,
  SwitchSharedProps,
  SwitchThumbActiveStyleProps,
  SwitchThumbComponent as SwitchThumbFrameComponent,
  SwitchThumbProps,
} from './types'
import { useSwitchNative, useThumbDirection } from './useSwitchNative'

export const SwitchThumbFrame = styled(View, {
  displayName: 'SwitchThumb',
  context: SwitchStyledContext,
})

export const SwitchFrame = styled(View, {
  displayName: 'Switch',
  context: SwitchStyledContext,
  render: 'button',
  tabIndex: 0,
})

export function createSwitch(createProps: {
  Frame?: SwitchFrameComponent
  Thumb?: SwitchThumbFrameComponent
  /**
   * theme the whole control swaps onto while checked, so the track fill and the
   * thumb move together. the `activeTheme` prop overrides it per instance.
   */
  activeTheme?: ThemeProps['name']
}) {
  const Frame = (createProps.Frame ?? SwitchFrame) as typeof SwitchFrame
  const Thumb = (createProps.Thumb ?? SwitchThumbFrame) as typeof SwitchThumbFrame

  Frame.staticConfig.context = SwitchStyledContext
  Thumb.staticConfig.context = SwitchStyledContext

  const SwitchThumbComponent = createStyledHOC(
    Thumb,
    function SwitchThumb(
      propsIn: SwitchSharedProps & SwitchThumbActiveStyleProps,
      forwardedRef
    ) {
      const props: Omit<GetProps<typeof Thumb>, keyof SwitchThumbProps> &
        SwitchThumbProps = propsIn
      const { size: sizeProp, activeStyle, ...thumbProps } = props
      const styledContext = SwitchStyledContext.useStyledContext()
      const { size: sizeContext, active, disabled, frameWidth = 0 } = styledContext
      const size = sizeProp ?? sizeContext ?? true
      const initialChecked = React.useRef(active).current
      const initialWidth = getVariableValue(props.width, 'size')
      const [thumbWidth, setThumbWidth] = React.useState(
        typeof initialWidth === 'number' ? initialWidth : 0
      )
      const distance = (frameWidth - thumbWidth) * (styledContext.rtl ? -1 : 1)
      const x = initialChecked ? (active ? 0 : -distance) : active ? distance : 0

      return (
        <Thumb
          ref={forwardedRef}
          size={size}
          alignSelf={initialChecked ? 'flex-end' : 'flex-start'}
          x={x}
          onLayout={composeEventHandlers(props.onLayout, (event) => {
            setThumbWidth(event.nativeEvent.layout.width)
          })}
          disabled={disabled}
          {...thumbProps}
          {...(active && activeStyle)}
        />
      )
    }
  )

  const SwitchComponent = createStyledHOC(
    Frame,
    function Switch(propsIn: SwitchExtraProps & SwitchSharedProps, forwardedRef) {
      const _props: SwitchProps = propsIn
      const {
        native,
        nativeProps,
        dir,
        checked: checkedProp,
        defaultChecked,
        onCheckedChange,
        activeStyle,
        activeTheme,
        ...props
      } = _props
      const [checked, setChecked] = useControllableState({
        prop: checkedProp,
        defaultProp: defaultChecked || false,
        onChange: onCheckedChange,
      })
      const styledContext = React.useContext(SwitchStyledContext.context)
      const localDirection =
        props.direction === 'ltr' ? 'ltr' : props.direction === 'rtl' ? 'rtl' : dir
      const direction = useDirection(localDirection, null)
      const { rtl, trackRef } = useThumbDirection(direction)
      const [frameWidth, setFrameInnerWidth] = React.useState(0)
      const { switchProps, bubbleInput, switchRef } = useSwitch(
        props as any,
        [checked, setChecked],
        // @ts-ignore TODO thestralui react 19 type error
        forwardedRef
      )
      const nativeSwitch = useSwitchNative({
        id: props.id,
        hasNativeOverrides: nativeProps != null,
        disabled: props.disabled,
        native,
        nativeProps:
          process.env.THESTRALUI_TARGET === 'native' && native
            ? {
                testID: props.testID,
                accessibilityLabel: props['aria-label'] ?? props.accessibilityLabel,
                accessibilityLabelledBy:
                  props['aria-labelledby'] ?? props.accessibilityLabelledBy,
                hitSlop: props.hitSlop ?? undefined,
                ...nativeProps,
              }
            : nativeProps,
        checked,
        setChecked,
      })

      if (!isWeb && shouldRenderNativePlatform(native)) {
        return nativeSwitch
      }

      if (
        !guardDrawnControl(
          'Switch',
          'same-style Switch',
          shouldRenderNativePlatform(native) ? 'native' : 'same-style'
        )
      )
        return null
      const disabled = props.disabled
      const size = styledContext.size ?? props.size ?? true

      const handleLayout = (event: LayoutChangeEvent) => {
        const next = event.nativeEvent.layout.width
        if (next !== frameWidth) {
          setFrameInnerWidth(next)
        }
      }

      return (
        <>
          <SwitchStyledContext.Provider
            size={size}
            active={checked}
            disabled={disabled}
            frameWidth={frameWidth}
            rtl={rtl}
          >
            <Frame
              ref={switchRef}
              render="button"
              // the track and the thumb swap onto one theme while checked, so
              // the fill and the knob move together. the key stays present with
              // a null value so toggling never re-parents the frame.
              theme={checked ? (activeTheme ?? createProps.activeTheme ?? null) : null}
              {...(isWeb && { type: 'button' })}
              direction={direction}
              size={size}
              {...props}
              {...(switchProps as any)}
              disabled={disabled}
              {...(checked && activeStyle)}
            >
              <View ref={trackRef} alignSelf="stretch" flex={1} onLayout={handleLayout}>
                {props.children}
              </View>
            </Frame>
          </SwitchStyledContext.Provider>

          {bubbleInput}
        </>
      )
    }
  )

  return withStaticProperties(SwitchComponent, {
    Frame,
    Thumb: SwitchThumbComponent,
  })
}

export const Switch = createSwitch({
  Frame: SwitchFrame,
  Thumb: SwitchThumbFrame,
})

export const SwitchThumb = Switch.Thumb
