import { PlatformColor } from '../../../styling/ports/native-host'
import { openLink } from '../../../runtime/ports/links'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/types/native-view'
import { nativeControlTarget } from '../../native-control-target'
import type { SizableTextProps } from '../../typography/text'
import { SizableText } from '../../typography/text'
import { plainSystemLabel, useInlineText } from '../../typography/text/body-text-provider'
import {
  Alert,
  Linking,
  type AccessibilityActionEvent,
} from '../../../styling/ports/native-host'

export interface AnchorExtraProps {
  href?: string
  target?: string
  rel?: string
}

export type AnchorProps = SizableTextProps & AnchorExtraProps

// The inline hit area and the standalone frame share the same touch inset.
const linkMetrics = isAndroid
  ? { size: 14, touchInset: 14, dark: '#d0bcff', light: '#6750a4' }
  : { size: 17, touchInset: 12, dark: '#0091ff', light: '#0088ff' }

const AnchorFrame = styled(SizableText, {
  displayName: 'Anchor',
  ...nativeControlTarget.minimumFrame,
  size: linkMetrics.size,
  textDecorationLine: isAndroid ? 'underline' : 'none',
  paddingVertical: linkMetrics.touchInset,
  className: 'tm-anchor',
  render: 'a',
})

export const Anchor = createStyledHOC(
  AnchorFrame,
  ({ href, target: _target, rel: _rel, ...props }: AnchorProps, ref) => {
    const inline = useInlineText()
    const messages = useMessages()
    const dark = useThemeScheme() === 'dark'
    const fallback = dark ? linkMetrics.dark : linkMetrics.light
    const linkColor = isAndroid
      ? (getNativeCapabilities().modules.ThestralMaterialControls?.systemColors?.(dark)
          ?.systemLink ?? fallback)
      : (PlatformColor?.('systemBlueColor') ?? fallback)
    const activate: NonNullable<AnchorProps['onPress']> = (event) => {
      props.onPress?.(event)
      if (
        href !== undefined &&
        !event?.defaultPrevented &&
        resolveControl('Anchor').kind === 'native'
      )
        void openLink(Linking, href, () => {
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
          hitSlop={linkMetrics.touchInset}
          onPress={activate}
        >
          {link}
        </View>
      )
    }
    return (
      <AnchorFrame
        color={linkColor as AnchorProps['color']}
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
