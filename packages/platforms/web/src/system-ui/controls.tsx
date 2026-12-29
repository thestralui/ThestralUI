'use client'

import type {
  FunctionComponent,
  InputHTMLAttributes,
  RefAttributes,
  ReactElement,
  SyntheticEvent,
} from 'react'
import type {
  ImageProps,
  PressableProps,
  ScrollViewProps,
  SwitchProps,
  ViewProps,
} from './control-props'
import * as Browser from '../react-native-compat'

// The workspace web hosts implement press responders, native-style scroll
// methods, text editing and image loading without requiring react-native.
type BrowserControl<Props, Host = HTMLElement> = FunctionComponent<
  Props & RefAttributes<Host>
>

type BrowserViewProps = Pick<
  ViewProps,
  'accessibilityLabel' | 'id' | 'nativeID' | 'onLayout' | 'style' | 'testID'
>

type BrowserPressableProps = Omit<BrowserViewProps, 'style'> &
  Pick<
    PressableProps,
    | 'accessibilityRole'
    | 'accessibilityState'
    | 'aria-disabled'
    | 'children'
    | 'delayLongPress'
    | 'disabled'
    | 'onBlur'
    | 'onFocus'
    | 'onHoverIn'
    | 'onHoverOut'
    | 'onLongPress'
    | 'onPressIn'
    | 'onPressMove'
    | 'onPressOut'
    | 'style'
  > & {
    onPress?: (event: SyntheticEvent<HTMLElement>) => void
  }

const PressableControl: BrowserControl<BrowserPressableProps> = ({
  accessibilityRole = 'button',
  disabled,
  accessibilityState,
  ...props
}) => (
  <Browser.Pressable
    {...props}
    accessibilityRole={accessibilityRole}
    disabled={disabled || accessibilityState?.disabled || props['aria-disabled']}
  />
)

type ScrollHost = HTMLElement & {
  scrollTo(options?: { x?: number; y?: number; animated?: boolean }): void
  scrollToEnd(options?: { animated?: boolean }): void
  getScrollableNode(): HTMLElement
  getInnerViewNode(): HTMLElement
}

type BrowserScrollProps = BrowserViewProps &
  Pick<
    ScrollViewProps,
    | 'children'
    | 'centerContent'
    | 'contentContainerStyle'
    | 'horizontal'
    | 'onContentSizeChange'
    | 'onScroll'
    | 'pagingEnabled'
    | 'scrollEnabled'
    | 'scrollEventThrottle'
    | 'showsHorizontalScrollIndicator'
    | 'showsVerticalScrollIndicator'
    | 'stickyHeaderIndices'
  >

const ScrollViewControl: BrowserControl<BrowserScrollProps, ScrollHost> =
  Browser.ScrollView as BrowserControl<BrowserScrollProps, ScrollHost>

type BrowserImageProps = Omit<BrowserViewProps, 'style'> &
  Pick<
    ImageProps,
    'blurRadius' | 'defaultSource' | 'onLoadStart' | 'onLoadEnd' | 'resizeMode' | 'style'
  > & {
    source?: Exclude<ImageProps['source'], readonly unknown[]> | string
    onLoad?: (event: { nativeEvent: Event }) => void
    onError?: (event: { nativeEvent: { error: string } }) => void
  }

const ImageControl: BrowserControl<BrowserImageProps> =
  Browser.Image as BrowserControl<BrowserImageProps>
const ActivityIndicatorControl: BrowserControl<
  BrowserViewProps & {
    animating?: boolean
    color?: string
    hidesWhenStopped?: boolean
    size?: 'small' | 'large' | number
  }
> = Browser.ActivityIndicator

type InputHost = HTMLInputElement | HTMLTextAreaElement
type BrowserInputProps = Pick<
  InputHTMLAttributes<InputHost>,
  | 'autoFocus'
  | 'autoComplete'
  | 'defaultValue'
  | 'disabled'
  | 'inputMode'
  | 'maxLength'
  | 'onBlur'
  | 'onChange'
  | 'onFocus'
  | 'placeholder'
  | 'readOnly'
  | 'value'
> &
  Pick<ViewProps, 'accessibilityLabel' | 'testID' | 'style' | 'id'> & {
    editable?: boolean
    multiline?: boolean
    secureTextEntry?: boolean
    onChangeText?: (text: string) => void
  }

const BrowserTextInput = Browser.TextInput as BrowserControl<BrowserInputProps, InputHost>
const TextInputControl: BrowserControl<BrowserInputProps, InputHost> = ({
  editable,
  readOnly,
  disabled,
  onChange,
  onChangeText,
  ...props
}) => {
  const locked = readOnly || editable === false
  return (
    <BrowserTextInput
      {...props}
      disabled={disabled}
      readOnly={locked}
      onChange={disabled || locked ? undefined : onChange}
      onChangeText={disabled || locked ? undefined : onChangeText}
    />
  )
}

type BrowserSwitchProps = Pick<
  SwitchProps,
  | 'testID'
  | 'id'
  | 'accessibilityLabel'
  | 'accessibilityState'
  | 'aria-disabled'
  | 'disabled'
  | 'style'
  | 'value'
  | 'onValueChange'
  | 'trackColor'
  | 'thumbColor'
> & {
  onChange?: (event: {
    nativeEvent: { value: boolean; target: EventTarget | null }
  }) => void
}

const switchTrack = {
  width: 40,
  height: 24,
  thumbGap: 2,
  active: '#1673cf',
  inactive: '#737373',
  thumb: 'white',
}
const switchThumbSize = switchTrack.height - 2 * switchTrack.thumbGap
const switchRadii = { track: switchTrack.height / 2, thumb: switchThumbSize / 2 }

// The lite package has no Switch. Give its focusable press target a checked
// state and a visible thumb. A switch also activates on Space.
const SwitchControl: BrowserControl<BrowserSwitchProps> = ({
  value = false,
  onChange,
  onValueChange,
  trackColor,
  thumbColor,
  disabled,
  accessibilityState,
  style,
  ...props
}) => {
  const locked = disabled || accessibilityState?.disabled || props['aria-disabled']
  return (
    <Browser.Pressable
      {...props}
      accessibilityRole="switch"
      accessibilityChecked={value}
      disabled={locked}
      onPress={(event: { target: EventTarget | null }) => {
        if (locked) return
        onChange?.({ nativeEvent: { value: !value, target: event.target } })
        onValueChange?.(!value)
      }}
      style={[
        {
          width: switchTrack.width,
          height: switchTrack.height,
          borderRadius: switchRadii.track,
          padding: switchTrack.thumbGap,
          alignItems: value ? 'flex-end' : 'flex-start',
          backgroundColor: value
            ? (trackColor?.true ?? switchTrack.active)
            : (trackColor?.false ?? switchTrack.inactive),
          opacity: locked ? 0.5 : 1,
        },
        style,
      ]}
    >
      <Browser.View
        style={{
          width: switchThumbSize,
          height: switchThumbSize,
          borderRadius: switchRadii.thumb,
          backgroundColor: thumbColor ?? switchTrack.thumb,
        }}
      />
    </Browser.Pressable>
  )
}

// Older browser builds also exposed these as zero-argument functions.
// React supplies a props object even for <Switch />, so a direct legacy
// call can keep its null result without affecting any mounted control.
function browserControl<Props extends object>(Host: FunctionComponent<Props>) {
  function Control(): null
  function Control(props: Props): ReactElement
  function Control(props?: Props) {
    return props === undefined ? null : <Host {...props} />
  }
  return Control
}

export const Pressable = browserControl(PressableControl)
export const ScrollView = browserControl(ScrollViewControl)
export const Image = browserControl(ImageControl)
export const ActivityIndicator = browserControl(ActivityIndicatorControl)
export const TextInput = browserControl(TextInputControl)
export const Switch = browserControl(SwitchControl)
