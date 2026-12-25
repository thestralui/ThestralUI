import { useDelayGroupContext } from '@thestralui/floating'
import { createRefComponent } from '@thestralui/core'
import type { YStackProps } from '@thestralui/stacks'
import { Paragraph } from '@thestralui/text'
import * as React from 'react'

import type { TooltipProps } from './Tooltip'
import { Tooltip } from './Tooltip'

export type TooltipSimpleProps = TooltipProps & {
  disabled?: boolean
  /** arrow size in px */
  size?: number
  label?: React.ReactNode
  children?: React.ReactNode
  contentProps?: YStackProps
}

export const TooltipSimple: React.FC<TooltipSimpleProps> = createRefComponent(
  ({ label, children, contentProps, disabled, size = 7, ...tooltipProps }, ref) => {
    'use no memo'

    const { isGrouped } = useDelayGroupContext()
    const child = React.Children.only(children)

    if (label == null || label === false || label === '') {
      return children
    }

    return (
      <Tooltip
        offset={15}
        delay={isGrouped ? undefined : 40}
        // ensure tooltips appear above dialogs and other portaled content
        zIndex={1_000_000}
        {...tooltipProps}
        {...(disabled ? { open: false } : null)}
      >
        <Tooltip.Trigger
          scope={tooltipProps.scope}
          {...((typeof label === 'string' || typeof label === 'number') && {
            'aria-label': String(label),
          })}
          asChild="except-style"
        >
          {ref && React.isValidElement(child)
            ? React.cloneElement(child, { ref } as any)
            : child}
        </Tooltip.Trigger>

        <Tooltip.Content
          scope={tooltipProps.scope}
          theme="brand"
          y="enter:-4px exit:-4px"
          scale="1 enter:0.96 exit:0.96"
          opacity="1 enter:0 exit:0"
          pointerEvents="none"
          paddingHorizontal="2"
          paddingVertical="1"
          borderRadius={6}
          boxShadow="0 2px 4px shadow-color"
          transition={{
            preset: 'quicker',
            properties: 'transform, opacity',
            opacity: { preset: 'quicker', spring: { overshootClamping: true } },
          }}
          {...contentProps}
        >
          <Tooltip.Arrow
            scope={tooltipProps.scope}
            size={size}
            backgroundColor="background"
            borderColor="border-color"
          />
          <Paragraph
            maxWidth="min(350px, calc(100vw - 64px))"
            overflow="hidden"
            textAlign="center"
            textWrap="web:balance"
            size="3"
          >
            {label}
          </Paragraph>
        </Tooltip.Content>
      </Tooltip>
    )
  }
)
