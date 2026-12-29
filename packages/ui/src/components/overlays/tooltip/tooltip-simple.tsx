import { useDelayGroupContext } from '../../../runtime/overlay/positioning'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import type { YStackProps } from '../../layout/stack'
import { Paragraph } from '../../typography/text'
import * as React from 'react'

import type { TooltipProps } from './tooltip.parts'
import { Tooltip } from './tooltip.parts'

const tooltipMetrics = { arrow: 7, offset: 15, corner: 6 }

export type TooltipSimpleProps = TooltipProps & {
  disabled?: boolean
  /** arrow size in px */
  size?: number
  label?: React.ReactNode
  children?: React.ReactNode
  contentProps?: YStackProps
}

export const TooltipSimple: React.FC<TooltipSimpleProps> = createRefComponent(
  (
    {
      label,
      children,
      contentProps,
      disabled,
      size = tooltipMetrics.arrow,
      ...tooltipProps
    },
    ref
  ) => {
    'use no memo'

    const { isGrouped } = useDelayGroupContext()

    if (disabled || !children || label == null || label === false || label === '') {
      return children
    }

    return (
      <Tooltip
        offset={tooltipMetrics.offset}
        delay={isGrouped ? undefined : 40}
        // ensure tooltips appear above dialogs and other portaled content
        zIndex={1_000_000}
        {...tooltipProps}
      >
        <Tooltip.Trigger scope={tooltipProps.scope} asChild="except-style" ref={ref}>
          {React.Children.only(children)}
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
          borderRadius={tooltipMetrics.corner}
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
