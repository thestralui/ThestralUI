import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostButton = htmlTemplates.button.type

import { ControlSymbol } from '../../media/icon/control-symbol'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { useThemeConfig } from '../../../styling/ThemeConfigContext'
import { resolveThemeName } from '../../../styling/theme/resolveThemeName'
import { useThemeName } from '../../../styling/theme/useThemeName'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { type GetProps } from '../../../styling/types/types'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useState, type ReactElement } from 'react'
import { useAlertStyle } from './alert-style'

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

const colors = {
  info: 'accent',
  success: 'green',
  warning: 'yellow',
  danger: 'red',
} as const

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
    const parent = useThemeName()
    const { themes } = useThemeConfig()
    const dismissLabel =
      dismissLabelProp ?? messages?.dismissLabel ?? catalog['alert.dismiss']
    const layout = useAlertStyle(size, variant)
    const [dismissed, setDismissed] = useState(false)
    const live = role === 'alert' ? 'assertive' : 'polite'
    const message = label ?? [title, description].filter(Boolean).join('. ')
    useAnnouncement(dismissed ? '' : message, live)

    if (dismissed) return null

    // Keep the short name so the theme host can follow scheme changes.
    const palette = resolveThemeName(parent, variant, themes, true)
      ? variant
      : variant === 'info' && resolveThemeName(parent, 'blue', themes, true)
        ? 'blue'
        : colors[variant]
    return (
      <AlertFrame
        size={size}
        {...layout.frame}
        {...frameProps}
        theme={theme ?? palette}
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
        <View flex={1} minWidth={0} {...layout.content}>
          <View
            {...layout.message}
            {...(!isWeb && {
              role,
              accessible: true,
              accessibilityLabel: message,
              accessibilityRole: role === 'alert' ? 'alert' : 'text',
              accessibilityLiveRegion: live,
            })}
          >
            {title && <MessageText {...layout.title}>{title}</MessageText>}
            {description && (
              <MessageText {...layout.description}>{description}</MessageText>
            )}
          </View>
          {action}
        </View>
        {onDismiss && (
          <DismissButton
            {...layout.dismiss}
            {...(isWeb
              ? { render: <HostButton type="button" aria-label={dismissLabel} /> }
              : { accessibilityLabel: dismissLabel })}
            onPress={() => {
              setDismissed(true)
              onDismiss()
            }}
          >
            {messages?.dismissMark === undefined ? (
              <ControlSymbol
                name="close"
                size={layout.closeSize}
                color={layout.closeColor}
              />
            ) : (
              <MessageText
                accessible={false}
                aria-hidden
                fontSize="7"
                color={layout.closeColor}
              >
                {messages.dismissMark}
              </MessageText>
            )}
          </DismissButton>
        )}
      </AlertFrame>
    )
  }
}
