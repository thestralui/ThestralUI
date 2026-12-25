import { createStyledHOC, styled, resolveControl } from '@thestralui/core'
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
  className: 'tm-anchor',
  render: 'a',
  role: 'link',
})

export const Anchor = createStyledHOC(
  AnchorFrame,
  ({ href, target: _target, rel: _rel, ...props }: AnchorProps, ref) => {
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
