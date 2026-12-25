import {
  createStyledHOC,
  getNativeCapabilities,
  isAndroid,
  styled,
  resolveControl,
  useMessages,
  useThemeScheme,
  View,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import type { SizableTextProps } from '@thestralui/text'
import { SizableText } from '@thestralui/text'
import { plainSystemLabel, useInlineText } from '@thestralui/text/internal-runtime'
import { Alert, Linking, type AccessibilityActionEvent } from 'react-native'

export interface AnchorExtraProps {
  href?: string
  target?: string
  rel?: string
}

export type AnchorProps = SizableTextProps & AnchorExtraProps

const AnchorFrame = styled(SizableText, {
  displayName: 'Anchor',
  ...nativeControlTarget.minimumFrame,
  size: isAndroid ? 14 : 17,
  textDecorationLine: isAndroid ? 'underline' : 'none',
  paddingVertical: isAndroid ? 14 : 12,
  className: 'tm-anchor',
  render: 'a',
})

export const Anchor = createStyledHOC(
  AnchorFrame,
  ({ href, target: _target, rel: _rel, ...props }: AnchorProps, ref) => {
    const inline = useInlineText()
    const messages = useMessages()
    const dark = useThemeScheme() === 'dark'
    const linkColor = isAndroid
      ? (getNativeCapabilities().modules.ThestralMaterialControls?.systemColors?.(dark)
          ?.systemLink ?? (dark ? '#d0bcff' : '#6750a4'))
      : (require('react-native').PlatformColor?.('systemBlueColor') ??
        (dark ? '#0091ff' : '#0088ff'))
    const activate: NonNullable<AnchorProps['onPress']> = (event) => {
      props.onPress?.(event)
      if (
        href !== undefined &&
        !event?.defaultPrevented &&
        resolveControl('Anchor').kind === 'native'
      )
        void Linking.openURL(href).catch(() => {
          Alert.alert(messages['anchor.error'])
        })
    }
    // React Native announces links on Android without adding ACTION_CLICK
    // to a text host. Leave an explicit activation handler in control.
    const actions = props.accessibilityActions ?? []
    const actionable = href !== undefined || !!props.onPress
    const ariaDisabled: unknown = props['aria-disabled']
    const interactive =
      isAndroid &&
      !props.disabled &&
      !props.accessibilityState?.disabled &&
      ariaDisabled !== true &&
      ariaDisabled !== 'true' &&
      actionable
    const reader = interactive && !actions.some((action) => action.name === 'activate')
    const link =
      href &&
      !inline &&
      !ref &&
      typeof props.children === 'string' &&
      plainSystemLabel(props, 'link', href)
    if (link) {
      // Inline links have intrinsic line boxes. Grow the finger target without
      // inserting a button's padding between consecutive lines of text.
      return (
        <View
          role="link"
          {...(isAndroid && { focusable: true })}
          accessible={props.accessible}
          accessibilityLabel={props.accessibilityLabel ?? String(props.children)}
          testID={props.testID}
          nativeID={props.nativeID}
          hitSlop={isAndroid ? 14 : 12}
          onPress={activate}
        >
          {link}
        </View>
      )
    }
    return (
      <AnchorFrame
        color={linkColor}
        role={actionable ? 'link' : undefined}
        {...(isAndroid && { focusable: interactive })}
        {...props}
        onPress={actionable ? activate : undefined}
        {...(reader && {
          accessibilityActions: [...actions, { name: 'activate' }],
          onAccessibilityAction: (event: AccessibilityActionEvent) => {
            if (event.nativeEvent.actionName === 'activate') {
              activate(event as unknown as Parameters<typeof activate>[0])
            } else props.onAccessibilityAction?.(event)
          },
        })}
        ref={ref as any}
      />
    )
  },
  { disableTheme: true }
)
