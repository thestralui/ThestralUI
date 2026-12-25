import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { isWeb } from '@thestralui/constants'
import {
  getConfig,
  styled,
  Text,
  Theme,
  View,
  type GetProps,
  useMessages,
} from '@thestralui/core'
import { useState, type ReactElement } from 'react'

export type AlertSize = 'sm' | 'md' | 'lg'
export type AlertVariant = 'info' | 'success' | 'warning' | 'danger'

export type AlertProps = Omit<
  GetProps<typeof View>,
  'children' | 'role' | 'size' | 'title'
> & {
  variant?: AlertVariant
  size?: AlertSize
  title?: string
  description?: string
  /** Decorative artwork. Include meaningful information in the message. */
  icon?: ReactElement
  /** A separately accessible control, such as a button or link. */
  action?: ReactElement
  role?: 'alert' | 'status'
  /** Show the dismiss button and receive its activation. */
  onDismiss?: () => void
  /** Localized name and visible mark for the dismiss action. */
  messages?: { dismissLabel?: string; dismissMark?: string }
  dismissLabel?: string
}

const AlertFrame = styled(View, {
  displayName: 'Alert',
  flexDirection: 'row',
  alignItems: 'flex-start',
  backgroundColor: 'background',
  borderColor: 'border-color',
  borderWidth: 1,
  variants: {
    size: {
      sm: { padding: '2', gap: '2', borderRadius: '2' },
      md: { padding: '4', gap: '3', borderRadius: '3' },
      lg: { padding: '6', gap: '4', borderRadius: '4' },
    },
  } as const,
})

const MessageText = styled(Text, {
  fontFamily: 'body',
  color: 'color',
  flexShrink: 1,
})

const DismissButton = styled(View, {
  role: 'button',
  ...(!isWeb && { accessible: true }),
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 44,
  minHeight: 44,
  backgroundColor: 'transparent',
  borderWidth: 0,
  cursor: 'web:pointer',
  outlineColor: 'focus-visible:color',
  outlineWidth: 'focus-visible:2px',
  outlineStyle: 'focus-visible:solid',
})

const hues = {
  info: 'accent',
  success: 'green',
  warning: 'yellow',
  danger: 'red',
} as const
const fontSize = { sm: '3', md: '5', lg: '7' } as const

export function createAlert(
  useAnnouncement: (message: string, live: 'assertive' | 'polite') => void
) {
  return function Alert({
    variant = 'info',
    size = 'md',
    role = variant === 'danger' || variant === 'warning' ? 'alert' : 'status',
    title,
    description,
    icon,
    action,
    onDismiss,
    messages,
    dismissLabel: dismissLabelProp,
    theme,
    accessibilityLabel,
    'aria-label': label = accessibilityLabel,
    ...frameProps
  }: AlertProps) {
    const catalog = useMessages()
    const dismissLabel =
      dismissLabelProp ?? messages?.dismissLabel ?? catalog['alert.dismiss']
    const [dismissed, setDismissed] = useState(false)
    const live = role === 'alert' ? 'assertive' : 'polite'
    const message = label ?? [title, description].filter(Boolean).join('. ')
    useAnnouncement(dismissed ? '' : message, live)

    if (dismissed) return null

    // Earlier theme packs name the information palette blue. Current packs use accent.
    const hue =
      variant === 'info' && 'light_blue' in getConfig().themes ? 'blue' : hues[variant]
    const frame = (
      <AlertFrame
        {...frameProps}
        theme={hue}
        size={size}
        {...(isWeb && {
          role,
          'aria-label': label,
          'aria-live': live,
          'aria-atomic': true,
        })}
      >
        {icon && (
          <View
            {...(isWeb
              ? { 'aria-hidden': true }
              : {
                  accessibilityElementsHidden: true,
                  importantForAccessibility: 'no-hide-descendants',
                })}
          >
            {icon}
          </View>
        )}
        <View flex={1} minWidth={0} gap="1">
          <View
            {...(!isWeb && {
              role,
              accessible: true,
              accessibilityLabel: message,
              accessibilityRole: role === 'alert' ? 'alert' : 'text',
              accessibilityLiveRegion: live,
            })}
          >
            {title && (
              <MessageText fontWeight="700" fontSize={fontSize[size]}>
                {title}
              </MessageText>
            )}
            {description && (
              <MessageText fontSize={fontSize[size]}>{description}</MessageText>
            )}
          </View>
          {action}
        </View>
        {onDismiss && (
          <DismissButton
            {...(isWeb
              ? { render: <button type="button" aria-label={dismissLabel} /> }
              : { accessibilityLabel: dismissLabel })}
            onPress={() => {
              setDismissed(true)
              onDismiss()
            }}
          >
            {messages?.dismissMark === undefined ? (
              <ControlSymbol name="close" />
            ) : (
              <MessageText accessible={false} aria-hidden fontSize="7">
                {messages.dismissMark}
              </MessageText>
            )}
          </DismissButton>
        )}
      </AlertFrame>
    )
    return theme ? <Theme name={theme}>{frame}</Theme> : frame
  }
}
