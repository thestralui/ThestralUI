'use client'

import type { GetProps } from '../../../styling/types/types'
import { ComponentContext, useConfiguration } from '../../../styling/ComponentContext'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { isValidElement, type ReactNode } from 'react'
import { YStack } from '../../layout/stack'
import { wrapChildrenInText } from '../../typography/text'

function legendLabel(children: ReactNode): string | undefined {
  if (Array.isArray(children)) {
    for (const child of children) {
      const label = legendLabel(child)
      if (label) return label
    }
  }
  if (
    isValidElement<{
      render?: unknown
      accessibilityLabel?: string
      'aria-label'?: string
      children?: ReactNode
    }>(children) &&
    children.props.render === 'legend'
  ) {
    const legend = children.props
    const title = legend['aria-label'] ?? legend.accessibilityLabel ?? legend.children
    if (typeof title === 'string' || typeof title === 'number') return String(title)
  }
}

const FieldsetStack = createStyledHOC(YStack, function FieldsetStack(props, ref) {
  const parent = useConfiguration()
  const disabled = parent.fieldsetDisabled || !!props.disabled
  const children = isWeb
    ? props.children
    : wrapChildrenInText(Text, { children: props.children })
  return (
    <ComponentContext.Provider {...parent} fieldsetDisabled={disabled}>
      <YStack
        {...(!isWeb && {
          role: props.accessibilityRole == null ? ('group' as const) : undefined,
          accessibilityLabel:
            props['aria-label'] ?? props.accessibilityLabel ?? legendLabel(children),
        })}
        {...props}
        ref={ref}
        disabled={disabled}
        pointerEvents={!isWeb && disabled ? 'none' : props.pointerEvents}
      >
        {children}
      </YStack>
    </ComponentContext.Provider>
  )
})

export const Fieldset = styled(FieldsetStack, {
  displayName: 'Fieldset',
  className: 'tm-fieldset',
  render: 'fieldset',

  // remove browser default styling
  display: 'flex',
  borderWidth: 0,
  ...(isWeb && { margin: 0, padding: 0, minWidth: 0, boxSizing: 'border-box' as const }),

  variants: {
    horizontal: {
      true: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
      },
      false: {
        flexDirection: 'column',
        alignItems: 'stretch',
        flexWrap: 'nowrap',
      },
    },
  } as const,
})

export type FieldsetProps = GetProps<typeof Fieldset>
