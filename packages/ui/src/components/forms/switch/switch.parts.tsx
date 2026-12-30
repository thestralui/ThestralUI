import { trackWidth } from '../../../runtime/ports/switch'
import { guardDrawnControl } from '../../../runtime/ports/control-mode'
import type { GetProps } from '../../../styling/types/types'
import { useComposedRefs } from '../../../runtime/refs'
import { useConfiguration } from '../../../styling/ComponentContext'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getVariableValue } from '../../../styling/createVariable'
import { isWeb } from '../../../runtime/environment'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { styled } from '../../../styling/styled'
import { type ThemeProps } from '../../../styling/types/types'
import { View } from '../../../styling/types/native-view'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { useSwitch } from './switch.headless'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import * as React from 'react'
import type { LayoutChangeEvent } from '../../../styling/types/native'
import { SwitchStyledContext } from './styled-context'
import type {
  SwitchComponent as SwitchFrameComponent,
  SwitchProps,
  SwitchExtraProps,
  SwitchSharedProps,
  SwitchThumbActiveStyleProps,
  SwitchThumbComponent as SwitchThumbFrameComponent,
  SwitchThumbProps,
} from './switch.types'
import { useSwitchNative, useThumbDirection } from './use-switch-native'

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

type SwitchFactoryProps<
  Track extends SwitchFrameComponent = SwitchFrameComponent,
  Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent,
> = {
  Frame?: Track
  Thumb?: Mark
  /**
   * theme the whole control swaps onto while checked, so the track fill and the
   * thumb move together. the `activeTheme` prop overrides it per instance.
   */
  activeTheme?: ThemeProps['name']
}

function createSwitch(createProps: SwitchFactoryProps) {
  const frame = (createProps.Frame ?? SwitchFrame) as typeof SwitchFrame
  const thumb = (createProps.Thumb ?? SwitchThumbFrame) as typeof SwitchThumbFrame
  // A custom styled component may also be used outside this switch.
  const Frame =
    frame.staticConfig && frame.staticConfig.context !== SwitchStyledContext
      ? styled(frame, { context: SwitchStyledContext })
      : frame
  const Thumb =
    thumb.staticConfig && thumb.staticConfig.context !== SwitchStyledContext
      ? styled(thumb, { context: SwitchStyledContext })
      : thumb

  const SwitchThumbComponent = createStyledHOC(
    Thumb.staticConfig ? Thumb : SwitchThumbFrame,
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
      const thumb = React.useRef<any>(null)
      const thumbRef = useComposedRefs(forwardedRef, thumb)
      const initialChecked = React.useRef(active).current
      const initialWidth = getVariableValue(props.width, 'size')
      const [thumbWidth, setThumbWidth] = React.useState(
        typeof initialWidth === 'number' ? initialWidth : 0
      )
      const distance = Math.max(0, frameWidth - thumbWidth) * (styledContext.rtl ? -1 : 1)
      const x = initialChecked ? (active ? 0 : -distance) : active ? distance : 0

      return (
        <Thumb
          ref={thumbRef}
          size={size}
          alignSelf={initialChecked ? 'flex-end' : 'flex-start'}
          x={x}
          disabled={disabled}
          {...thumbProps}
          onLayout={composeEventHandlers(props.onLayout, (event) => {
            setThumbWidth(
              isWeb
                ? (trackWidth(thumb.current) ?? event.nativeEvent.layout.width)
                : event.nativeEvent.layout.width
            )
          })}
          {...(active && activeStyle)}
        />
      )
    }
  )

  const SwitchComponent = createStyledHOC(
    Frame.staticConfig ? Frame : SwitchFrame,
    function Switch(propsIn: SwitchExtraProps & SwitchSharedProps, forwardedRef) {
      const _props: SwitchProps & { onLayout?: (event: LayoutChangeEvent) => void } =
        propsIn
      const {
        native,
        nativeProps,
        dir,
        checked: checkedProp,
        defaultChecked,
        onCheckedChange,
        activeStyle,
        activeTheme = createProps.activeTheme,
        ...props
      } = _props
      const disabled =
        useConfiguration().fieldsetDisabled ||
        props.disabled ||
        props.accessibilityState?.disabled ||
        props['aria-disabled'] === true
      const [checked, setChecked] = useControllableState({
        notifyOnEdit: true,
        prop: checkedProp,
        defaultProp: defaultChecked || false,
        onChange: onCheckedChange,
      })
      const styledContext = React.useContext(SwitchStyledContext.context)
      const frame = React.useRef<any>(null)
      const localDirection =
        props.direction === 'ltr' ? 'ltr' : props.direction === 'rtl' ? 'rtl' : dir
      const direction = useDirection(localDirection, null)
      const { rtl, trackRef } = useThumbDirection(direction)
      const measureRef = useComposedRefs(frame, trackRef)
      const [frameWidth, setFrameInnerWidth] = React.useState(0)
      const { switchProps, bubbleInput, switchRef } = useSwitch(
        {
          ...props,
          disabled,
          ...(isWeb && { checked: checkedProp, defaultChecked }),
        } as any,
        [checked, setChecked],
        // The headless web frame below renders a button. Native forwards the ref unchanged.
        forwardedRef as React.Ref<HTMLButtonElement>
      )
      // useSwitch maps this alias to aria-labelledby on the DOM. A custom
      // drawn native frame can still use the original prop.
      if (isWeb) delete props.labeledBy
      const platform = !isWeb && shouldRenderNativePlatform(native)
      const nativeOptions = {
        rootProps: props,
        direction,
        ref: forwardedRef,
        id: props.id,
        hasNativeOverrides: nativeProps != null,
        disabled,
        native,
        nativeProps:
          process.env.THESTRALUI_TARGET === 'native' && platform
            ? {
                testID: props.testID,
                accessibilityLabel:
                  props['aria-label'] ??
                  props.accessibilityLabel ??
                  switchProps.accessibilityLabel,
                accessibilityLabelledBy:
                  props['aria-labelledby'] ?? props.accessibilityLabelledBy,
                hitSlop: props.hitSlop ?? undefined,
                ...nativeProps,
                onLayout: composeEventHandlers(props.onLayout, nativeProps?.onLayout, {
                  checkDefaultPrevented: false,
                }),
              }
            : nativeProps,
        checked,
        setChecked,
      }
      const nativeSwitch = useSwitchNative(nativeOptions)

      if (platform) {
        return nativeSwitch
      }

      if (
        !guardDrawnControl(
          'Switch',
          'same-style Switch',
          platform ? 'native' : 'same-style'
        )
      )
        return null
      const size = styledContext.size ?? props.size ?? true

      const handleLayout = (event: LayoutChangeEvent) => {
        const next = isWeb
          ? (trackWidth(frame.current) ?? event.nativeEvent.layout.width)
          : event.nativeEvent.layout.width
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
              theme={checked ? (activeTheme ?? null) : null}
              {...(isWeb && { type: 'button' })}
              direction={direction}
              size={size}
              {...props}
              {...(switchProps as any)}
              disabled={disabled}
              {...(checked && activeStyle)}
            >
              {props.asChild ? (
                props.children
              ) : (
                <View
                  ref={measureRef}
                  alignSelf="stretch"
                  flex={1}
                  justifyContent="center"
                  onLayout={handleLayout}
                >
                  {props.children}
                </View>
              )}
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

// Styled frames contribute their variants to the control that renders them.
// Keep the built-in track and thumb independent of any consumer's skin.
type SkinVariants<Frame> = Frame extends {
  __tama: [unknown, unknown, unknown, unknown, infer Variants, unknown]
}
  ? Omit<Variants, keyof (typeof SwitchFrame)['__tama'][4] | 'disabled'>
  : {}

type WithFrameVariants<Control, Extra> = Control extends {
  __tama: [
    infer Props,
    infer Ref,
    infer Native,
    infer Styles extends object,
    infer Variants,
    infer Statics,
  ]
}
  ? import('../../../styling/types/types').ThestralUIComponent<
      Props,
      Ref,
      Native,
      Styles,
      Variants & Extra,
      Statics
    >
  : Control

type CustomSwitch<Track, Mark> = keyof Track | keyof Mark extends never
  ? typeof Switch
  : import('../../../styling/withStaticProperties').Combined<
      WithFrameVariants<typeof Switch, Track>,
      {
        Frame: typeof Switch.Frame
        Thumb: WithFrameVariants<typeof SwitchThumb, Mark>
      }
    >

function createSwitchWithVariants<
  Track extends SwitchFrameComponent = SwitchFrameComponent,
  Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent,
>(
  createProps: SwitchFactoryProps<Track, Mark>
): CustomSwitch<SkinVariants<Track>, SkinVariants<Mark>>
function createSwitchWithVariants(createProps: SwitchFactoryProps): typeof Switch
function createSwitchWithVariants(createProps: SwitchFactoryProps) {
  return createSwitch(createProps)
}

export { createSwitchWithVariants as createSwitch }
