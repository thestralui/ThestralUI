import {
  createStyledHOC,
  getNativeCapabilities,
  styled,
  resolveControl,
  useThemeScheme,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import type { SizableTextProps } from '@thestralui/text'
import { SizableText } from '@thestralui/text'
import { Linking, Platform, type AccessibilityActionEvent } from 'react-native'

export interface AnchorExtraProps {
  href?: string
  target?: string
  rel?: string
}

export type AnchorProps = SizableTextProps & AnchorExtraProps

const AnchorFrame = styled(SizableText, {
  displayName: 'Anchor',
  ...nativeControlTarget.minimumFrame,
  size: Platform.OS === 'android' ? 14 : 17,
  textDecorationLine: Platform.OS === 'android' ? 'underline' : 'none',
  paddingVertical: Platform.OS === 'android' ? 14 : 12,
  className: 'tm-anchor',
  render: 'a',
  role: 'link',
})

export const Anchor = createStyledHOC(
  AnchorFrame,
  ({ href, target: _target, rel: _rel, ...props }: AnchorProps, ref) => {
    const dark = useThemeScheme() === 'dark'
    const linkColor =
      Platform.OS === 'android'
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
        void Linking.openURL(href).catch(() => {})
    }
    // React Native announces links on Android without adding ACTION_CLICK
    // to a text host. Leave an explicit activation handler in control.
    const actions = props.accessibilityActions ?? []
    const reader =
      Platform.OS === 'android' &&
      !props.disabled &&
      !props.accessibilityState?.disabled &&
      !props['aria-disabled'] &&
      (href !== undefined || props.onPress) &&
      !actions.some((action) => action.name === 'activate')
    return (
      <AnchorFrame
        color={linkColor}
        {...props}
        onPress={activate}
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
  }
)
