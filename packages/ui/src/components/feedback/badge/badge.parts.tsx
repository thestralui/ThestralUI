import { htmlTemplates } from '../../../styling/html/htmlHosts'

import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { SystemLabel } from '../../../styling/systemLabel'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { type GetProps } from '../../../styling/types/types'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useCountStyle } from './count-style'
import type { ReactElement, ReactNode } from 'react'

const BadgeFrame = styled(View, {
  displayName: 'Badge',
  ...(isWeb && { render: htmlTemplates.span.type, display: 'inline-flex' }),
  alignSelf: 'flex-start',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  borderRadius: 'full',
  variants: {
    variant: {
      solid: { backgroundColor: 'color' },
      soft: { backgroundColor: 'color/15' },
      outline: { backgroundColor: 'transparent', borderColor: 'color', borderWidth: 1 },
    },
    placement: {
      'top-start': {
        position: 'absolute',
        top: 0,
        start: 0,
        zIndex: 1,
        pointerEvents: 'none',
      },
      'top-end': {
        position: 'absolute',
        top: 0,
        end: 0,
        zIndex: 1,
        pointerEvents: 'none',
      },
    },
  } as const,
})

const Label = styled(Text, {
  displayName: 'BadgeLabel',
  fontFamily: 'body',
  textAlign: 'center',
})

const sizes = {
  small: { font: 'xs', padding: '1.5', diameter: '1.5' },
  medium: { font: 'sm', padding: '2', diameter: '2' },
  large: { font: 'base', padding: '2.5', diameter: '2.5' },
} as const

type BadgeContentProps = {
  decorateBadge?: (
    child: ReactNode,
    value: string,
    spokenValue: string,
    testID?: string
  ) => ReactElement | undefined
  size?: keyof typeof sizes
  count?: number
  /** Visible label for counts above 99. The exact count supplies the default accessible name. */
  overflowLabel?: string
  dot?: boolean
}

export type BadgeProps = GetProps<typeof BadgeFrame> & BadgeContentProps

export const Badge = createStyledHOC(
  BadgeFrame,
  (
    {
      variant = 'solid',
      size: requestedSize,
      count,
      overflowLabel,
      dot = false,
      children,
      decorateBadge,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      accessibilityLabel,
      accessibilityLabelledBy,
      ...props
    }: BadgeProps,
    ref
  ) => {
    const messages = useMessages()
    // Icon slots supply a numeric glyph size. Badge owns a distinct set of
    // named sizes, so an inherited pixel size must not index this table.
    const size = typeof requestedSize === 'string' ? requestedSize : 'medium'
    const { font, padding, diameter } = sizes[size]
    const foreground = props.color
    const defaultAppearance =
      !props.placement &&
      props.backgroundColor == null &&
      (!('bg' in props) || props.bg == null) &&
      foreground == null &&
      props.style == null
    const countStyle = useCountStyle(size, defaultAppearance)
    const numbered = !dot && count != null && variant === 'solid' && props.theme == null
    const materialCount =
      numbered &&
      defaultAppearance &&
      size === 'medium' &&
      !isWeb &&
      getNativeCapabilities().modules.ThestralMaterialControls?.plainLabels
    const label =
      ariaLabel ??
      accessibilityLabel ??
      (!dot && count != null ? String(count) : undefined)
    const labelledBy = ariaLabelledBy ?? accessibilityLabelledBy
    const decorative = dot && !label && !labelledBy?.length
    const live = !decorative && (dot || count != null)
    const content =
      count == null
        ? children
        : count > 99
          ? (overflowLabel ?? messages['badge.overflow'])
          : count

    if (
      props.asChild === true &&
      numbered &&
      defaultAppearance &&
      size === 'medium' &&
      !isWeb &&
      getNativeCapabilities().platform === 'ios'
    ) {
      const row = decorateBadge?.(
        children,
        String(content),
        label ?? String(count),
        props.testID
      )
      if (row) return row
    }

    return (
      <BadgeFrame
        ref={ref}
        variant={variant}
        {...(dot
          ? { width: diameter, height: diameter }
          : { paddingHorizontal: padding, paddingVertical: '0.5' })}
        {...(numbered && countStyle.frame)}
        {...(isWeb
          ? {
              role: live ? 'status' : undefined,
              'aria-live': live ? 'polite' : undefined,
              'aria-label': label,
              'aria-labelledby': Array.isArray(labelledBy)
                ? labelledBy.join(' ')
                : labelledBy,
              'aria-hidden': decorative || undefined,
            }
          : {
              accessible: !decorative,
              accessibilityRole: decorative ? undefined : 'text',
              accessibilityLabel: label,
              accessibilityLabelledBy:
                ariaLabelledBy?.trim().split(/\s+/) ?? accessibilityLabelledBy,
              accessibilityLiveRegion: live ? 'polite' : undefined,
              accessibilityElementsHidden: decorative,
              importantForAccessibility: decorative ? 'no-hide-descendants' : undefined,
            })}
        {...props}
      >
        {dot ? null : materialCount ? (
          <SystemLabel typography="badge" text={String(content)} />
        ) : (
          <Label
            color={variant === 'solid' ? 'background' : 'color'}
            fontSize={font}
            lineHeight={font}
            {...(numbered && countStyle.label)}
            {...(foreground != null && { color: foreground })}
          >
            {content}
          </Label>
        )}
      </BadgeFrame>
    )
  }
)
